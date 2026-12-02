use crate::models::{AppState, VersionResponse, APP_USER_AGENT, VERSIONS_FALLBACK_URL, VERSIONS_URL};
use std::fs;
#[cfg(windows)]
use std::fs::File;
#[cfg(windows)]
use std::io::{Read, Write};
use std::path::Path;
use std::sync::{Arc, Mutex};
use std::time::Duration;

pub fn fetch_versions() -> Option<VersionResponse> {
    #[cfg(windows)]
    {
        for url in [VERSIONS_URL, VERSIONS_FALLBACK_URL] {
            if let Ok(res) = minreq::get(url)
                .with_header("User-Agent", APP_USER_AGENT)
                .with_timeout(10)
                .send()
            {
                if res.status_code == 200 {
                    if let Ok(raw) = res.as_str() {
                        if let Some(parsed) = VersionResponse::parse(raw) {
                            return Some(parsed);
                        }
                    }
                }
            }
        }
        None
    }

    #[cfg(unix)]
    {
        for url in [VERSIONS_URL, VERSIONS_FALLBACK_URL] {
            if let Ok(out) = std::process::Command::new("curl")
                .args(["-fsSL", "-A", APP_USER_AGENT, "--max-time", "10", url])
                .output()
            {
                if out.status.success() {
                    if let Ok(raw) = std::str::from_utf8(&out.stdout) {
                        if let Some(parsed) = VersionResponse::parse(raw) {
                            return Some(parsed);
                        }
                    }
                }
            }
        }
        None
    }
}

#[cfg(windows)]
pub fn download_file(
    url: &str,
    dest: &Path,
    state_mutex: &Arc<Mutex<AppState>>,
    start_pct: f32,
    end_pct: f32,
) -> Result<(), String> {
    let mut response = minreq::get(url)
        .with_header("User-Agent", APP_USER_AGENT)
        .with_timeout(120)
        .send_lazy()
        .map_err(|e| format!("Erreur réseau ({}) : {}", url, e))?;

    if !(200..300).contains(&response.status_code) {
        return Err(format!("Serveur HTTP {} pour {}", response.status_code, url));
    }

    let total_size: Option<u64> = response
        .headers
        .iter()
        .find(|(k, _)| k.eq_ignore_ascii_case("content-length"))
        .and_then(|(_, v)| v.trim().parse().ok());

    let tmp = dest.with_extension("dl_part");
    let mut out = File::create(&tmp).map_err(|e| format!("Création fichier impossible : {}", e))?;
    let mut buf = [0u8; 65536];
    let mut downloaded: u64 = 0;

    loop {
        let n = response
            .read(&mut buf)
            .map_err(|e| format!("Erreur de lecture réseau : {}", e))?;
        if n == 0 {
            break;
        }
        out.write_all(&buf[..n])
            .map_err(|e| format!("Erreur d'écriture disque : {}", e))?;
        downloaded += n as u64;

        if let Some(total) = total_size.filter(|&t| t > 0) {
            let ratio = (downloaded as f32 / total as f32).clamp(0.0, 1.0);
            if let Ok(mut s) = state_mutex.lock() {
                s.progress = start_pct + (end_pct - start_pct) * ratio;
            }
        }
    }

    drop(out);
    fs::rename(&tmp, dest).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("Finalisation du téléchargement impossible : {}", e)
    })?;
    Ok(())
}

#[cfg(unix)]
pub fn download_file(
    url: &str,
    dest: &Path,
    state_mutex: &Arc<Mutex<AppState>>,
    start_pct: f32,
    end_pct: f32,
) -> Result<(), String> {
    let tmp = dest.with_extension("dl_part");
    let hdr = dest.with_extension("dl_hdr");
    let _ = fs::remove_file(&tmp);
    let _ = fs::remove_file(&hdr);

    let mut child = std::process::Command::new("curl")
        .args([
            "-fsSL",
            "-A",
            APP_USER_AGENT,
            "--connect-timeout",
            "15",
            "--max-time",
            "180",
            "-D",
            &hdr.to_string_lossy(),
            "-o",
            &tmp.to_string_lossy(),
            url,
        ])
        .stderr(std::process::Stdio::piped())
        .spawn()
        .map_err(|e| format!("curl introuvable ou impossible à lancer : {}", e))?;

    let status = loop {
        if let Some(st) = child
            .try_wait()
            .map_err(|e| format!("Erreur attente curl : {}", e))?
        {
            break st;
        }
        let total = fs::read_to_string(&hdr).ok().and_then(|raw| {
            raw.lines()
                .filter_map(|l| l.split_once(':'))
                .filter(|(k, _)| k.trim().eq_ignore_ascii_case("content-length"))
                .filter_map(|(_, v)| v.trim().parse::<u64>().ok())
                .next_back()
        });
        if let (Some(tot), Ok(meta)) = (total.filter(|&t| t > 0), fs::metadata(&tmp)) {
            let ratio = (meta.len() as f32 / tot as f32).clamp(0.0, 1.0);
            if let Ok(mut s) = state_mutex.lock() {
                s.progress = start_pct + (end_pct - start_pct) * ratio;
            }
        }
        std::thread::sleep(Duration::from_millis(120));
    };

    let _ = fs::remove_file(&hdr);
    if !status.success() {
        let _ = fs::remove_file(&tmp);
        return Err(format!("Téléchargement échoué (curl code {:?}) pour {}", status.code(), url));
    }
    if let Ok(mut s) = state_mutex.lock() {
        s.progress = end_pct;
    }
    fs::rename(&tmp, dest).map_err(|e| {
        let _ = fs::remove_file(&tmp);
        format!("Finalisation du téléchargement impossible : {}", e)
    })?;
    Ok(())
}
