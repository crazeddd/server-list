use std::{net::IpAddr, time::Duration};

use anyhow::{Context, Result, anyhow, bail};
use sqlx::PgPool;
use tokio::{
    io::{AsyncRead, AsyncReadExt, AsyncWriteExt},
    net::{TcpStream, lookup_host},
    task::JoinSet,
    time::{interval, timeout},
};
use uuid::Uuid;

use super::models::{ProbeResult, ServerTarget};

const PROBE_INTERVAL: Duration = Duration::from_secs(30);
const PROBE_TIMEOUT: Duration = Duration::from_secs(5);
const BATCH_SIZE: usize = 8;

pub fn start_monitor(db: PgPool) {
    tokio::spawn(async move {
        let mut ticker = interval(PROBE_INTERVAL);
        ticker.tick().await;
        loop {
            ticker.tick().await;
            if let Err(error) = check_due_servers(&db).await {
                tracing::error!(%error, "server monitoring cycle failed");
            }
        }
    });
}

async fn check_due_servers(db: &PgPool) -> Result<()> {
    let servers = sqlx::query_as::<_, ServerTarget>(
        "SELECT id, network, port FROM servers
         WHERE deleted_at IS NULL AND owner_id IS NOT NULL
           AND (last_checked_at IS NULL OR last_checked_at < NOW() - INTERVAL '30 seconds')
         ORDER BY last_checked_at NULLS FIRST
         LIMIT 100",
    )
    .fetch_all(db)
    .await
    .context("failed to load servers due for monitoring")?;

    for batch in servers.chunks(BATCH_SIZE) {
        let mut jobs = JoinSet::new();
        for server in batch.iter().cloned() {
            jobs.spawn(async move {
                let id = server.id;
                let result = probe(&server.network, server.port as u16).await;
                (id, result)
            });
        }

        while let Some(joined) = jobs.join_next().await {
            let (id, result) = joined.context("server probe task failed")?;
            store_result(db, id, result).await?;
        }
    }
    Ok(())
}

async fn store_result(db: &PgPool, id: Uuid, result: Result<ProbeResult>) -> Result<()> {
    match result {
        Ok(result) => {
            sqlx::query(
                "UPDATE servers SET status = 'online', online = TRUE, players_online = $2,
                 players_max = $3, latency_ms = $4, last_checked_at = NOW()
                 WHERE id = $1 AND deleted_at IS NULL",
            )
            .bind(id)
            .bind(result.players_online)
            .bind(result.players_max)
            .bind(result.latency_ms)
            .execute(db)
            .await
            .context("failed to store successful server probe")?;
        }
        Err(error) => {
            tracing::debug!(server_id = %id, %error, "server status probe failed");
            sqlx::query(
                "UPDATE servers SET
                 status = CASE WHEN status = 'pending' THEN 'pending' ELSE 'offline' END,
                 online = CASE WHEN status = 'pending' THEN NULL ELSE FALSE END,
                 players_online = NULL, players_max = NULL, latency_ms = NULL, last_checked_at = NOW()
                 WHERE id = $1 AND deleted_at IS NULL",
            )
            .bind(id)
            .execute(db)
            .await
            .context("failed to store unsuccessful server probe")?;
        }
    }
    Ok(())
}

async fn probe(host: &str, port: u16) -> Result<ProbeResult> {
    timeout(PROBE_TIMEOUT, probe_inner(host, port))
        .await
        .context("Minecraft status probe timed out")?
}

async fn probe_inner(host: &str, port: u16) -> Result<ProbeResult> {
    let addresses = lookup_host((host, port))
        .await
        .context("failed to resolve Minecraft server address")?;
    let address = addresses
        .filter(|address| is_public_ip(address.ip()))
        .next()
        .ok_or_else(|| anyhow!("server address did not resolve to a public IP"))?;

    let mut stream = TcpStream::connect(address)
        .await
        .context("failed to connect to Minecraft server")?;
    let started = tokio::time::Instant::now();

    let host_bytes = host.as_bytes();
    let mut handshake = Vec::with_capacity(host_bytes.len() + 8);
    push_varint(&mut handshake, 0);
    push_varint(&mut handshake, 765);
    push_varint(&mut handshake, host_bytes.len() as i32);
    handshake.extend_from_slice(host_bytes);
    handshake.extend_from_slice(&port.to_be_bytes());
    push_varint(&mut handshake, 1);
    let mut packet = Vec::with_capacity(handshake.len() + 5);
    push_varint(&mut packet, handshake.len() as i32);
    packet.extend_from_slice(&handshake);
    stream.write_all(&packet).await?;
    stream.write_all(&[1, 0]).await?;

    let packet_length = read_varint(&mut stream).await?;
    if !(1..=1_048_576).contains(&packet_length) {
        bail!("invalid Minecraft status packet length");
    }
    let mut response = vec![0; packet_length as usize];
    stream.read_exact(&mut response).await?;
    let mut offset = 0;
    if read_varint_from_slice(&response, &mut offset)? != 0 {
        bail!("unexpected Minecraft status packet");
    }
    let json_length = read_varint_from_slice(&response, &mut offset)?;
    if json_length < 0 || offset + json_length as usize > response.len() {
        bail!("invalid Minecraft status payload length");
    }
    let status: serde_json::Value =
        serde_json::from_slice(&response[offset..offset + json_length as usize])
            .context("Minecraft status response was not valid JSON")?;
    let players = &status["players"];
    let players_online = players["online"]
        .as_i64()
        .and_then(|value| i32::try_from(value).ok());
    let players_max = players["max"]
        .as_i64()
        .and_then(|value| i32::try_from(value).ok());

    Ok(ProbeResult {
        players_online,
        players_max,
        latency_ms: i32::try_from(started.elapsed().as_millis()).ok(),
    })
}

fn is_public_ip(address: IpAddr) -> bool {
    match address {
        IpAddr::V4(address) => {
            let octets = address.octets();
            !address.is_private()
                && !address.is_loopback()
                && !address.is_link_local()
                && !address.is_broadcast()
                && !address.is_documentation()
                && !address.is_unspecified()
                && !address.is_multicast()
                && octets[0] != 0
                && !(octets[0] == 100 && (64..=127).contains(&octets[1]))
                && !(octets[0] == 192 && octets[1] == 0 && octets[2] == 0)
                && !(octets[0] == 198 && (18..=19).contains(&octets[1]))
                && octets[0] < 240
        }
        IpAddr::V6(address) => {
            let value = u128::from(address);
            (0x2000_0000_0000_0000_0000_0000_0000_0000..=0x3fff_ffff_ffff_ffff_ffff_ffff_ffff_ffff)
                .contains(&value)
                && value >> 96 != 0x2001_0db8
                && value >> 112 != 0x2002
                && !(value >> 96 == 0x2001_0000 && (value >> 80) & 0xffff == 0)
        }
    }
}

async fn read_varint<R: AsyncRead + Unpin>(reader: &mut R) -> Result<i32> {
    let mut value = 0;
    for shift in (0..35).step_by(7) {
        let byte = reader.read_u8().await?;
        value |= i32::from(byte & 0x7f) << shift;
        if byte & 0x80 == 0 {
            return Ok(value);
        }
    }
    bail!("invalid Minecraft variable-length integer")
}

fn read_varint_from_slice(bytes: &[u8], offset: &mut usize) -> Result<i32> {
    let mut value = 0;
    for shift in (0..35).step_by(7) {
        let byte = *bytes
            .get(*offset)
            .ok_or_else(|| anyhow!("truncated Minecraft packet"))?;
        *offset += 1;
        value |= i32::from(byte & 0x7f) << shift;
        if byte & 0x80 == 0 {
            return Ok(value);
        }
    }
    bail!("invalid Minecraft variable-length integer")
}

fn push_varint(bytes: &mut Vec<u8>, mut value: i32) {
    loop {
        if value & !0x7f == 0 {
            bytes.push(value as u8);
            return;
        }
        bytes.push((value as u8 & 0x7f) | 0x80);
        value = ((value as u32) >> 7) as i32;
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use std::net::{Ipv4Addr, Ipv6Addr};

    #[test]
    fn allows_public_addresses_and_rejects_non_public_ranges() {
        assert!(is_public_ip(IpAddr::V4(Ipv4Addr::new(1, 1, 1, 1))));
        assert!(!is_public_ip(IpAddr::V4(Ipv4Addr::new(127, 0, 0, 1))));
        assert!(!is_public_ip(IpAddr::V4(Ipv4Addr::new(100, 64, 0, 1))));
        assert!(is_public_ip(IpAddr::V6(
            "2606:4700:4700::1111".parse().unwrap()
        )));
        assert!(!is_public_ip(IpAddr::V6(Ipv6Addr::LOCALHOST.into())));
        assert!(!is_public_ip(IpAddr::V6("2001:db8::1".parse().unwrap())));
        assert!(!is_public_ip(IpAddr::V6("2002::1".parse().unwrap())));
        assert!(!is_public_ip(IpAddr::V6("2001:0::1".parse().unwrap())));
    }

    #[test]
    fn variable_integer_round_trips() {
        for value in [0, 1, 127, 128, 255, 765, 2_097_151] {
            let mut encoded = Vec::new();
            push_varint(&mut encoded, value);
            let mut offset = 0;
            assert_eq!(
                read_varint_from_slice(&encoded, &mut offset).unwrap(),
                value
            );
            assert_eq!(offset, encoded.len());
        }
    }
}
