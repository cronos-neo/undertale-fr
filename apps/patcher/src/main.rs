#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

mod detect;
mod engine;
mod json;
mod models;
mod os;
mod ui;

use crate::detect::is_project_patched;
use crate::engine::fetch_versions;
use crate::models::{lock_state, AppState, GameProject};
use crate::ui::{load_window_icon, PatcherApp};
use std::sync::{Arc, Mutex};

fn main() {
    let state = Arc::new(Mutex::new(AppState::default()));

    // Support preview snapshot mode via env UT_PATCHER_PREVIEW for visual verification
    if let Ok(preview) = std::env::var("UT_PATCHER_PREVIEW") {
        let mut s = lock_state(&state);
        match preview.as_str() {
            "options_ry" => {
                s.selected_project = GameProject::RedAndYellow;
                s.install_mode = crate::models::InstallMode::ExistingDirectory;
                s.custom_dir = "/home/cronos/Desktop/Undertale Red and Yellow FR".to_string();
                s.current_step = crate::models::Step::Options;
            }
            "options_auto" => {
                s.selected_project = GameProject::UndertaleYellow;
                s.install_mode = crate::models::InstallMode::AutoRepack;
                s.current_step = crate::models::Step::Options;
            }
            "success" => {
                s.selected_project = GameProject::RedAndYellow;
                s.success_kind = crate::models::SuccessKind::Installed;
                s.patched_version = "2.1.4".to_string();
                s.final_game_dir = Some(std::path::PathBuf::from("/home/cronos/Games/Undertale Red & Yellow FR"));
                s.success_message = "Undertale Red & Yellow a été traduit en français avec succès !".to_string();
                s.current_step = crate::models::Step::Success;
            }
            _ => {}
        }
    }

    let state_bg = Arc::clone(&state);
    std::thread::spawn(move || {
        if let Some(versions) = fetch_versions() {
            let mut s = lock_state(&state_bg);
            for &p in &GameProject::ALL {
                if let Some(Some(path)) = s.detected_games.get(&p) {
                    if is_project_patched(p, path, Some(&versions)) {
                        s.already_patched_projects.insert(p);
                    }
                }
            }
            s.version_data = Some(versions);
        }
    });

    let icon = load_window_icon();
    let mut settings = egui_software_backend::SoftwareBackendAppConfiguration::new()
        .app_id(Some("undertale-trilogy-patcher".to_string()))
        .inner_size(Some(egui::vec2(1180.0, 740.0)))
        .min_inner_size(Some(egui::vec2(1180.0, 740.0)))
        .max_inner_size(Some(egui::vec2(1180.0, 740.0)))
        .decorations(Some(false))
        .title(Some("Undertale Trilogy Patcher — Équipe Undertale FR".to_string()))
        .resizable(Some(false));

    if let Some(icon) = icon {
        settings = settings.icon(Some(icon));
    }

    if let Err(err) = egui_software_backend::run_app_with_software_backend(settings, move |ctx| {
        PatcherApp::new(&ctx, Arc::clone(&state))
    }) {
        eprintln!("Erreur fatale GUI : {:?}", err);
    }
}

#[cfg(test)]
mod tests {
    use std::path::Path;

    #[test]
    fn verify_inprocess_xdelta_matches_fixture_if_present() {
        let src = Path::new("/home/cronos/Bureau/CRONOS/undertale project/sources/ry-base-en/data.win");
        let patch = Path::new("/home/cronos/Bureau/CRONOS/undertale project/ry-fr-v2.2.0.xdelta");
        if !src.exists() || !patch.exists() {
            return;
        }
        let tmp = crate::os::TempDir::new().unwrap();
        let out = tmp.path().join("data.win");
        crate::engine::apply_xdelta_patch(src, patch, &out).expect("xdelta3 decode must succeed");
        let sha = crate::detect::calculate_file_sha256(&out).unwrap();
        assert_eq!(
            sha,
            "90dd4f6c1b7250f4bf86349c98d82c432d01f89d30cbb3464ca8a0a9cce445b2"
        );
    }

    #[test]
    fn verify_undertale_steam_xdelta_matches_fixture_if_present() {
        let base_lin = Path::new("/home/cronos/.steam/debian-installation/steamapps/common/Undertale/assets/game.unx.bak");
        let patch_lin = Path::new("/home/cronos/Bureau/CRONOS/undertale project/patches/ut-fr-linux-v1.8.xdelta");
        if base_lin.exists() && patch_lin.exists() {
            let tmp = crate::os::TempDir::new().unwrap();
            let out = tmp.path().join("game.unx");
            crate::engine::apply_xdelta_patch(base_lin, patch_lin, &out).expect("UT Linux xdelta decode must succeed");
            assert_eq!(
                crate::detect::calculate_file_sha256(&out).unwrap(),
                "4cb9837366083f895fd831be9ed6eced8b7ab7bfbdfd3f310b6e7f6119eddcec"
            );
        }
        let base_win = Path::new("/home/cronos/Bureau/CRONOS/undertale project/sources/undertale depo/undertale vania data.win/data.win");
        let patch_win = Path::new("/home/cronos/Bureau/CRONOS/undertale project/patches/ut-fr-win-v1.8.xdelta");
        if base_win.exists() && patch_win.exists() {
            let tmp = crate::os::TempDir::new().unwrap();
            let out = tmp.path().join("data.win");
            crate::engine::apply_xdelta_patch(base_win, patch_win, &out).expect("UT Win xdelta decode must succeed");
            assert_eq!(
                crate::detect::calculate_file_sha256(&out).unwrap(),
                "4cb9837366083f895fd831be9ed6eced8b7ab7bfbdfd3f310b6e7f6119eddcec"
            );
        }
    }

    #[test]
    fn render_ui_previews() {
        use crate::models::{AppState, GameProject, InstallMode, Step, SuccessKind};
        use egui_software_backend::{BufferMutRef, ColorFieldOrder, EguiSoftwareRender};
        use std::sync::{Arc, Mutex};

        let out_dir = std::env::var_os("PATCHER_PREVIEW_DIR")
            .map(std::path::PathBuf::from)
            .unwrap_or_else(std::env::temp_dir);
        std::fs::create_dir_all(&out_dir).unwrap();

        type PreviewScenario = (&'static str, Box<dyn Fn(&mut AppState)>);
        let scenarios: [PreviewScenario; 4] = [
            ("main", Box::new(|s| { s.current_step = Step::MainSelection; })),
            ("options_ry", Box::new(|s| {
                s.selected_project = GameProject::RedAndYellow;
                s.install_mode = InstallMode::ExistingDirectory;
                s.custom_dir = "/home/cronos/Desktop/Undertale Red and Yellow FR".to_string();
                s.current_step = Step::Options;
            })),
            ("options_auto", Box::new(|s| {
                s.selected_project = GameProject::UndertaleYellow;
                s.install_mode = InstallMode::AutoRepack;
                s.auto_install_dir = "/home/cronos/Games/Undertale Yellow FR".to_string();
                s.current_step = Step::Options;
            })),
            ("success", Box::new(|s| {
                s.selected_project = GameProject::RedAndYellow;
                s.success_kind = SuccessKind::Installed;
                s.patched_version = "2.1.4".to_string();
                s.final_game_dir = Some(std::path::PathBuf::from("/home/cronos/Games/Undertale Red & Yellow FR"));
                s.success_message = "Undertale Red & Yellow a été traduit en français avec succès !".to_string();
                s.current_step = Step::Success;
            })),
        ];

        for (name, setup) in scenarios {
            let state = Arc::new(Mutex::new(AppState::default()));
            setup(&mut crate::models::lock_state(&state));

            let ctx = egui::Context::default();
            let mut app = crate::ui::PatcherApp::new(&ctx, Arc::clone(&state));
            let mut sw = EguiSoftwareRender::new(ColorFieldOrder::Rgba);
            let (w, h) = (1180usize, 740usize);
            let mut pixels = vec![[0u8; 4]; w * h];

            for _ in 0..2 {
                let raw = egui::RawInput {
                    screen_rect: Some(egui::Rect::from_min_size(egui::Pos2::ZERO, egui::vec2(w as f32, h as f32))),
                    ..Default::default()
                };
                let out = ctx.run_ui(raw, |ui| app.render_ui(ui));
                let prims = ctx.tessellate(out.shapes, out.pixels_per_point);
                let mut buf_ref = BufferMutRef::new(&mut pixels, w, h);
                sw.render(&mut buf_ref, &prims, &out.textures_delta, out.pixels_per_point);
            }

            use std::io::Write;
            let mut f = std::fs::File::create(out_dir.join(format!("patcher_{name}.ppm"))).unwrap();
            writeln!(f, "P6\n{w} {h}\n255").unwrap();
            let rgb: Vec<u8> = pixels.iter().flat_map(|p| [p[0], p[1], p[2]]).collect();
            f.write_all(&rgb).unwrap();
        }
    }
}
