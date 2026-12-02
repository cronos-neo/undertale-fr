use super::widgets::*;
use super::PatcherApp;
use crate::detect::{get_default_install_dir, has_game_data, is_project_patched};
use crate::models::{lock_state, GameProject, InstallMode, Step, SuccessKind};
use crate::os::{launch_game, open_folder, pick_folder, pick_zip_file};
use egui::{
    Align, Align2, Color32, CornerRadius, FontId, Margin, Pos2, Rect, RichText, Sense, Stroke,
    StrokeKind, Vec2,
};
use std::path::PathBuf;
use std::time::Duration;

impl PatcherApp {
    pub(super) fn render_main_selection(&mut self, ui: &mut egui::Ui) {
        let avail_w = ui.available_width();
        let avail_h = ui.available_height();
        let (card_w, card_h, card_gap) = (260.0, 390.0, 48.0);
        let margin_x = ((avail_w - (card_w * 3.0 + card_gap * 2.0)) * 0.5).max(0.0);
        let top_margin = ((avail_h - (card_h + 24.0)) * 0.5).clamp(8.0, 46.0);
        let mut chosen: Option<GameProject> = None;

        ui.add_space(top_margin);
        ui.horizontal(|ui| {
            ui.add_space(margin_x);
            for (i, &proj) in GameProject::ALL.iter().enumerate() {
                if i > 0 { ui.add_space(card_gap); }
                let (card_rect, card_resp) = ui.allocate_exact_size(Vec2::new(card_w, card_h), Sense::click());
                let is_h = card_resp.hovered();
                if is_h { ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand); }
                if card_resp.clicked() { chosen = Some(proj); }

                let draw_rect = if is_h { card_rect.translate(Vec2::new(0.0, -3.0)) } else { card_rect };
                ui.painter().rect_filled(draw_rect.translate(Vec2::new(0.0, if is_h { 14.0 } else { 8.0 })).expand(3.0), CornerRadius::same(7), Color32::from_rgba_unmultiplied(0, 0, 0, if is_h { 175 } else { 125 }));
                if let Some(tex) = self.capsule_tex(proj) {
                    ui.painter().image(tex.id(), draw_rect, Rect::from_min_max(Pos2::ZERO, Pos2::new(1.0, 1.0)), Color32::WHITE);
                }
                ui.painter().rect_stroke(draw_rect, CornerRadius::same(5), Stroke::new(if is_h { 2.0_f32 } else { 1.0_f32 }, if is_h { BORDER_UNDERTALE } else { BORDER_IDLE }), StrokeKind::Outside);
            }
        });

        if let Some(proj) = chosen {
            let mut s = lock_state(&self.state);
            s.selected_project = proj;
            s.auto_install_dir = get_default_install_dir(proj).to_string_lossy().to_string();
            if let Some(Some(path)) = s.detected_games.get(&proj).cloned() {
                s.custom_dir = path.to_string_lossy().to_string();
                s.install_mode = InstallMode::ExistingDirectory;
            } else {
                s.custom_dir.clear();
                s.install_mode = if proj.supports_repack() { InstallMode::AutoRepack } else { InstallMode::ExistingDirectory };
            }
            s.force_reinstall = false;
            s.current_step = Step::Options;
        }
    }

    pub(super) fn render_options(&mut self, ui: &mut egui::Ui) {
        let (proj, mode, mut custom_dir, mut auto_dir, manual_repack, mut backup_data, mut create_shortcut, mut force_reinstall, target_ver, version_data) = {
            let s = lock_state(&self.state);
            (
                s.selected_project, s.install_mode, s.custom_dir.clone(), s.auto_install_dir.clone(),
                s.manual_repack_path.clone(), s.backup_data, s.create_shortcut, s.force_reinstall,
                s.target_version_label(s.selected_project), s.version_data.clone(),
            )
        };

        let valid_custom = !custom_dir.trim().is_empty() && has_game_data(PathBuf::from(custom_dir.trim()).as_path());
        let is_already = mode == InstallMode::ExistingDirectory && valid_custom && is_project_patched(proj, PathBuf::from(custom_dir.trim()).as_path(), version_data.as_ref());
        let has_backup = valid_custom && {
            let p = PathBuf::from(custom_dir.trim());
            p.join("data.win.bak").exists() || p.join("data.win.backup").exists() || p.join("assets/game.unx.bak").exists() || p.join("assets/game.unx.backup").exists() || p.join("game.unx.bak").exists()
        };

        let avail_w = ui.available_width();
        let avail_h = ui.available_height();
        let left_w = 224.0;
        let right_w = (avail_w - left_w - 28.0).clamp(620.0, 810.0);
        let margin_x = ((avail_w - (left_w + right_w + 28.0)) * 0.5).max(0.0);
        let top_margin = ((avail_h - 496.0) * 0.5).clamp(2.0, 20.0);

        let mut next_mode = mode;
        let (mut browse_game, mut browse_auto, mut browse_zip, mut trigger_install, mut trigger_restore, mut go_back) = (false, false, false, false, false, false);

        ui.add_space(top_margin);
        ui.horizontal(|ui| {
            ui.add_space(margin_x);

            // Colonne gauche : Jaquette pure + résumé éditorial (sans bouton isolé en bas)
            egui::Frame::NONE
                .fill(BG_PANEL)
                .stroke(Stroke::new(1.2_f32, BORDER_IDLE))
                .corner_radius(CornerRadius::same(4))
                .inner_margin(Margin::symmetric(14, 16))
                .show(ui, |ui| {
                    ui.set_width(left_w);
                    ui.vertical_centered(|ui| {
                        if let Some(tex) = self.capsule_tex(proj) {
                            let img_w = left_w - 28.0;
                            let img_h = img_w * 1.5;
                            let (img_rect, _) = ui.allocate_exact_size(Vec2::new(img_w, img_h), Sense::hover());
                            ui.painter().rect_filled(img_rect.translate(Vec2::new(0.0, 6.0)), CornerRadius::same(4), Color32::from_rgba_unmultiplied(0, 0, 0, 140));
                            ui.painter().image(tex.id(), img_rect, Rect::from_min_max(Pos2::ZERO, Pos2::new(1.0, 1.0)), Color32::WHITE);
                            ui.painter().rect_stroke(img_rect, CornerRadius::same(4), Stroke::new(1.0_f32, BORDER_IDLE), StrokeKind::Outside);
                            ui.add_space(12.0);
                        }
                        ui.label(RichText::new(proj.title()).size(14.0).strong().color(TEXT_PRIMARY));
                        ui.add_space(3.0);
                        ui.label(RichText::new(format!("{} • v{}", proj.subtitle(), target_ver)).size(11.2).color(ACCENT_GOLD));
                        ui.add_space(3.0);
                        ui.label(RichText::new(proj.team()).size(10.8).color(TEXT_MUTED));
                        ui.add_space(10.0);
                        ui.add(egui::Label::new(RichText::new(proj.short_desc()).size(10.8).color(TEXT_SECONDARY)).wrap());
                    });
                });

            ui.add_space(20.0);

            // Colonne droite : Panneau structuré + barre d'action unifiée
            egui::Frame::NONE
                .fill(BG_PANEL)
                .stroke(Stroke::new(1.2_f32, BORDER_IDLE))
                .corner_radius(CornerRadius::same(4))
                .inner_margin(Margin::symmetric(22, 16))
                .show(ui, |ui| {
                    ui.set_width(right_w);
                    ui.vertical(|ui| {
                        let card_w = right_w - 44.0;

                        if let Some(btex) = self.banner_tex(proj) {
                            let (banner_rect, _) = ui.allocate_exact_size(Vec2::new(card_w, 88.0), Sense::hover());
                            let rect_ratio = banner_rect.width() / banner_rect.height();
                            let tex_ratio = btex.size_vec2().x / btex.size_vec2().y;
                            let uv = if tex_ratio > rect_ratio {
                                let uw = rect_ratio / tex_ratio;
                                let u0 = (1.0 - uw) * 0.5;
                                Rect::from_min_max(Pos2::new(u0, 0.0), Pos2::new(u0 + uw, 1.0))
                            } else {
                                let vh = tex_ratio / rect_ratio;
                                let v0 = (1.0 - vh) * 0.5;
                                Rect::from_min_max(Pos2::new(0.0, v0), Pos2::new(1.0, v0 + vh))
                            };
                            ui.painter().image(btex.id(), banner_rect, uv, Color32::WHITE);
                            for step_i in 0..7 {
                                let t1 = (step_i + 1) as f32 / 7.0;
                                let y0 = banner_rect.max.y - 42.0 + (step_i as f32 / 7.0) * 42.0;
                                let y1 = banner_rect.max.y - 42.0 + t1 * 42.0;
                                ui.painter().rect_filled(Rect::from_min_max(Pos2::new(banner_rect.min.x, y0), Pos2::new(banner_rect.max.x, y1)), CornerRadius::ZERO, Color32::from_rgba_unmultiplied(14, 14, 19, (t1 * t1 * 245.0) as u8));
                            }
                            ui.painter().rect_stroke(banner_rect, CornerRadius::same(3), Stroke::new(1.0_f32, BORDER_IDLE), StrokeKind::Outside);
                            let hp = Pos2::new(banner_rect.min.x + 18.0, banner_rect.max.y - 15.0);
                            draw_pixel_heart(ui.painter(), hp, proj.accent());
                            ui.painter().text(hp + Vec2::new(14.0, 0.0), Align2::LEFT_CENTER, proj.title(), FontId::proportional(13.5), TEXT_PRIMARY);
                            ui.add_space(10.0);
                        }

                        ui.label(RichText::new("MÉTHODE D'INSTALLATION").size(11.0).strong().color(TEXT_SECONDARY));
                        ui.add_space(6.0);

                        if proj.supports_repack() {
                            if draw_option_card(ui, "Pack Complet Autonome FR", "Télécharge et installe le jeu intégral prêt à jouer en français.", next_mode == InstallMode::AutoRepack, proj.accent(), Vec2::new(card_w, 50.0)).clicked() {
                                next_mode = InstallMode::AutoRepack;
                            }
                            // Source locale (.zip) logiquement rattachée directement à la carte Pack Complet !
                            if next_mode == InstallMode::AutoRepack {
                                ui.add_space(4.0);
                                egui::Frame::NONE
                                    .fill(BG_INPUT)
                                    .stroke(Stroke::new(1.0_f32, BORDER_IDLE))
                                    .corner_radius(CornerRadius::same(3))
                                    .inner_margin(Margin::symmetric(10, 4))
                                    .show(ui, |ui| {
                                        ui.set_width(card_w - 20.0);
                                        ui.horizontal(|ui| {
                                            let src_label = manual_repack
                                                .as_ref()
                                                .map(|p| format!("Archive locale : {}", p.file_name().unwrap_or_default().to_string_lossy()))
                                                .unwrap_or_else(|| "Source : Téléchargement automatique (undertale-fr.cronos.build)".to_string());
                                            ui.label(RichText::new(src_label).size(11.2).color(if manual_repack.is_some() { ACCENT_GOLD } else { TEXT_SECONDARY }));
                                            ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                                                if undertale_secondary_button(ui, "Archive .zip...", VecIcon::Zip, Vec2::new(118.0, 26.0)).clicked() {
                                                    browse_zip = true;
                                                }
                                            });
                                        });
                                    });
                            }
                            ui.add_space(6.0);
                            if draw_option_card(ui, "Patcher un Dossier Existant", "Applique le patch différentiel sur votre copie locale sans toucher aux sauvegardes.", next_mode == InstallMode::ExistingDirectory, proj.accent(), Vec2::new(card_w, 50.0)).clicked() {
                                next_mode = InstallMode::ExistingDirectory;
                            }
                        } else {
                            draw_option_card(ui, &format!("Installer la Traduction Officielle FR v{}", target_ver), "Applique le patch complet sur votre version Steam, GOG ou locale.", true, proj.accent(), Vec2::new(card_w, 50.0));
                        }

                        ui.add_space(12.0);
                        ui.allocate_ui_with_layout(Vec2::new(card_w, 22.0), egui::Layout::left_to_right(Align::Center), |ui| {
                            ui.label(RichText::new(if next_mode == InstallMode::AutoRepack { "DOSSIER D'INSTALLATION" } else { "EMPLACEMENT DU JEU" }).size(11.0).strong().color(TEXT_SECONDARY));
                            ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                                if next_mode == InstallMode::ExistingDirectory {
                                    if is_already {
                                        ui.label(RichText::new("Traduction à jour").size(11.0).color(ACCENT_GOLD));
                                    } else if valid_custom {
                                        ui.label(RichText::new("Dossier valide").size(11.0).color(TEXT_SECONDARY));
                                    } else if !custom_dir.trim().is_empty() {
                                        ui.label(RichText::new("Data introuvable").size(11.0).color(STATUS_ERR));
                                    }
                                }
                            });
                        });
                        ui.add_space(4.0);

                        egui::Frame::NONE
                            .fill(BG_INPUT)
                            .stroke(Stroke::new(1.0_f32, BORDER_IDLE))
                            .corner_radius(CornerRadius::same(3))
                            .inner_margin(Margin::symmetric(8, 4))
                            .show(ui, |ui| {
                                ui.set_width(card_w - 16.0);
                                ui.horizontal(|ui| {
                                    let target_str = if next_mode == InstallMode::AutoRepack { &mut auto_dir } else { &mut custom_dir };
                                    ui.add_sized([(card_w - 140.0).max(160.0), 28.0], egui::TextEdit::singleline(target_str).frame(egui::Frame::NONE).font(FontId::monospace(12.0)).hint_text("Sélectionnez le dossier du jeu..."));
                                    ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                                        if undertale_secondary_button(ui, "Parcourir", VecIcon::Folder, Vec2::new(108.0, 28.0)).clicked() {
                                            if next_mode == InstallMode::AutoRepack { browse_auto = true; } else { browse_game = true; }
                                        }
                                    });
                                });
                            });

                        ui.add_space(10.0);

                        // Ligne d'options alignée (zéro texte vert flottant)
                        ui.allocate_ui_with_layout(Vec2::new(card_w, 26.0), egui::Layout::left_to_right(Align::Center), |ui| {
                            draw_undertale_checkbox(ui, &mut backup_data, "Sauvegarder (.bak)", next_mode == InstallMode::ExistingDirectory);
                            ui.add_space(14.0);
                            draw_undertale_checkbox(ui, &mut create_shortcut, "Raccourci Bureau", true);
                            if is_already {
                                ui.add_space(14.0);
                                draw_undertale_checkbox(ui, &mut force_reinstall, "Forcer la réinstallation", true);
                            }
                        });

                        ui.add_space(12.0);
                        ui.separator();
                        ui.add_space(10.0);

                        // Barre d'actions unifiée avec hiérarchie claire (Retour à gauche, VO si dispo, CTA principal à droite)
                        let can_launch = next_mode == InstallMode::AutoRepack || valid_custom;
                        ui.allocate_ui_with_layout(Vec2::new(card_w, 40.0), egui::Layout::left_to_right(Align::Center), |ui| {
                            if undertale_secondary_button(ui, "Bibliothèque", VecIcon::BackArrow, Vec2::new(132.0, 40.0)).clicked() {
                                go_back = true;
                            }
                            if has_backup && next_mode == InstallMode::ExistingDirectory {
                                ui.add_space(8.0);
                                if undertale_secondary_button(ui, "Restaurer VO", VecIcon::None, Vec2::new(124.0, 40.0)).clicked() {
                                    trigger_restore = true;
                                }
                            }
                            ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                                let cta = if is_already && !force_reinstall {
                                    "VÉRIFIER L'INSTALLATION"
                                } else if next_mode == InstallMode::AutoRepack {
                                    "INSTALLER LE JEU"
                                } else {
                                    "APPLIQUER LE PATCH"
                                };
                                if undertale_primary_button(ui, cta, Some(proj.accent()), can_launch, Vec2::new(244.0, 40.0)).clicked() {
                                    trigger_install = true;
                                }
                            });
                        });
                    });
                });
        });

        {
            let mut s = lock_state(&self.state);
            s.install_mode = next_mode;
            s.custom_dir = custom_dir;
            s.auto_install_dir = auto_dir;
            s.backup_data = backup_data;
            s.create_shortcut = create_shortcut;
            s.force_reinstall = force_reinstall;
        }

        if browse_game {
            if let Some(folder) = pick_folder() { lock_state(&self.state).custom_dir = folder.to_string_lossy().to_string(); }
        }
        if browse_auto {
            if let Some(folder) = pick_folder() { lock_state(&self.state).auto_install_dir = folder.to_string_lossy().to_string(); }
        }
        if browse_zip {
            if let Some(zip_file) = pick_zip_file() { lock_state(&self.state).manual_repack_path = Some(zip_file); }
        }
        if go_back {
            lock_state(&self.state).current_step = Step::MainSelection;
        } else if trigger_restore {
            self.spawn_job(true, "Restauration des fichiers originaux (.bak)...", 0.25);
        } else if trigger_install {
            self.spawn_job(false, "Préparation de l'installation...", 0.05);
        }
    }

    pub(super) fn render_patching(&mut self, ui: &mut egui::Ui, ctx: &egui::Context) {
        ctx.request_repaint_after(Duration::from_millis(50));
        let (proj, progress, status, is_restore, is_repack) = {
            let s = lock_state(&self.state);
            (s.selected_project, s.progress, s.status_message.clone(), s.is_restore_mode, s.install_mode == InstallMode::AutoRepack)
        };
        let title = if is_restore {
            "RESTAURATION DE LA VERSION ORIGINALE"
        } else if is_repack {
            "INSTALLATION DU PACK COMPLET EN COURS"
        } else {
            "APPLICATION DE LA TRADUCTION FRANÇAISE"
        };

        draw_undertale_dialog_box(ui, Vec2::new(600.0, 260.0), BORDER_UNDERTALE, |ui| {
            ui.add_space(6.0);
            ui.horizontal(|ui| {
                let (hr, _) = ui.allocate_exact_size(Vec2::splat(16.0), Sense::hover());
                draw_pixel_heart(ui.painter(), hr.center(), proj.accent());
                ui.add_space(6.0);
                ui.label(RichText::new(proj.title()).size(13.0).color(TEXT_SECONDARY));
            });
            ui.add_space(10.0);
            ui.label(RichText::new(title).size(17.0).strong().color(TEXT_PRIMARY));
            ui.add_space(14.0);
            ui.label(RichText::new(&status).size(13.0).color(TEXT_SECONDARY));
            ui.add_space(18.0);
            draw_progress_bar(ui, progress);
            ui.add_space(10.0);
            ui.label(RichText::new(format!("{:.0} %", progress.clamp(0.0, 1.0) * 100.0)).monospace().size(13.0).color(ACCENT_GOLD));
            ui.add_space(8.0);
            ui.label(RichText::new("Ne fermez pas cette fenêtre pendant le traitement des fichiers.").size(11.5).color(TEXT_MUTED));
        });
    }

    pub(super) fn render_success(&mut self, ui: &mut egui::Ui) {
        let (proj, kind, version, final_dir, msg) = {
            let s = lock_state(&self.state);
            (s.selected_project, s.success_kind, s.patched_version.clone(), s.final_game_dir.clone(), s.success_message.clone())
        };
        let (kicker, headline) = match kind {
            SuccessKind::AlreadyUpToDate => ("STATUT : À JOUR", "VOTRE JEU EST PRÊT"),
            SuccessKind::Restored => ("STATUT : RESTAURÉ", "VERSION ORIGINALE RÉTABLIE"),
            SuccessKind::Installed => ("SAUVEGARDE PRÊTE", "TRADUCTION INSTALLÉE AVEC SUCCÈS"),
        };
        let (mut do_launch, mut do_open_dir, mut do_reinstall, mut do_home) = (false, false, false, false);

        draw_undertale_dialog_box(ui, Vec2::new(710.0, 420.0), BORDER_UNDERTALE, |ui| {
            let (star_rect, _) = ui.allocate_exact_size(Vec2::splat(32.0), Sense::hover());
            draw_save_star(ui.painter(), star_rect.center(), ACCENT_GOLD, 3.0);
            ui.add_space(6.0);
            ui.label(RichText::new(kicker).size(11.0).strong().color(ACCENT_GOLD));
            ui.add_space(3.0);
            ui.label(RichText::new(headline).size(19.0).strong().color(TEXT_PRIMARY));
            ui.add_space(5.0);
            ui.label(RichText::new(&msg).size(12.5).color(TEXT_SECONDARY));
            ui.add_space(16.0);

            egui::Frame::NONE
                .fill(BG_PANEL)
                .stroke(Stroke::new(1.0_f32, BORDER_IDLE))
                .corner_radius(CornerRadius::same(4))
                .inner_margin(Margin::symmetric(18, 14))
                .show(ui, |ui| {
                    ui.set_width(610.0);
                    ui.horizontal(|ui| {
                        if let Some(ctex) = self.capsule_tex(proj) {
                            let (cr, _) = ui.allocate_exact_size(Vec2::new(68.0, 102.0), Sense::hover());
                            ui.painter().image(ctex.id(), cr, Rect::from_min_max(Pos2::ZERO, Pos2::new(1.0, 1.0)), Color32::WHITE);
                            ui.painter().rect_stroke(cr, CornerRadius::same(3), Stroke::new(1.0_f32, BORDER_IDLE), StrokeKind::Outside);
                            ui.add_space(18.0);
                        }
                        ui.vertical(|ui| {
                            ui.add_space(6.0);
                            ui.horizontal(|ui| {
                                let (hr, _) = ui.allocate_exact_size(Vec2::splat(16.0), Sense::hover());
                                draw_pixel_heart(ui.painter(), hr.center(), proj.accent());
                                ui.add_space(6.0);
                                ui.label(RichText::new(proj.title()).size(15.0).strong().color(TEXT_PRIMARY));
                            });
                            ui.add_space(6.0);
                            ui.label(
                                RichText::new(format!("Version installée : v{}  ·  {}", version, proj.team()))
                                    .size(12.2)
                                    .color(TEXT_SECONDARY),
                            );
                            ui.add_space(8.0);
                            let path_str = final_dir.as_ref().map(|p| p.to_string_lossy().to_string()).unwrap_or_else(|| "Dossier inconnu".to_string());
                            let short = if path_str.len() > 54 { format!("...{}", &path_str[path_str.len() - 51..]) } else { path_str.clone() };
                            ui.label(RichText::new(short).monospace().size(11.5).color(TEXT_MUTED)).on_hover_text(path_str);
                        });
                    });
                });

            ui.add_space(20.0);
            if undertale_primary_button(ui, "LANCER LE JEU MAINTENANT", Some(proj.accent()), true, Vec2::new(320.0, 42.0)).clicked() {
                do_launch = true;
            }
            ui.add_space(12.0);
            ui.horizontal(|ui| {
                let btn_count = if kind == SuccessKind::AlreadyUpToDate { 3.0 } else { 2.0 };
                let row_w = btn_count * 148.0 + (btn_count - 1.0) * 12.0;
                ui.add_space(((ui.available_width() - row_w) * 0.5).max(0.0));
                if undertale_secondary_button(ui, "Ouvrir le dossier", VecIcon::Folder, Vec2::new(148.0, 36.0)).clicked() {
                    do_open_dir = true;
                }
                if kind == SuccessKind::AlreadyUpToDate {
                    ui.add_space(12.0);
                    if undertale_secondary_button(ui, "Réinstaller / Réparer", VecIcon::None, Vec2::new(148.0, 36.0)).clicked() {
                        do_reinstall = true;
                    }
                }
                ui.add_space(12.0);
                if undertale_secondary_button(ui, "Bibliothèque", VecIcon::LibraryGrid, Vec2::new(148.0, 36.0)).clicked() {
                    do_home = true;
                }
            });
        });

        if do_launch {
            if let Some(dir) = final_dir {
                if let Err(e) = launch_game(proj, &dir) {
                    let mut s = lock_state(&self.state);
                    s.current_step = Step::Error;
                    s.error_message = e;
                }
            }
        } else if do_open_dir {
            if let Some(dir) = final_dir { let _ = open_folder(&dir); }
        } else if do_reinstall {
            let mut s = lock_state(&self.state);
            s.force_reinstall = true;
            s.current_step = Step::Options;
        } else if do_home {
            let mut s = lock_state(&self.state);
            s.force_reinstall = false;
            s.current_step = Step::MainSelection;
        }
    }

    pub(super) fn render_error(&mut self, ui: &mut egui::Ui) {
        let (proj, err_msg) = {
            let s = lock_state(&self.state);
            (s.selected_project, s.error_message.clone())
        };
        let (mut retry, mut back_opts, mut back_home) = (false, false, false);

        draw_undertale_dialog_box(ui, Vec2::new(640.0, 350.0), STATUS_ERR, |ui| {
            if let Some(ttex) = &self.tex_toby {
                ui.add(egui::Image::new((ttex.id(), Vec2::new(40.0, 34.0))));
                ui.add_space(6.0);
            }
            ui.label(RichText::new("UNE ERREUR EST SURVENUE").size(18.0).strong().color(STATUS_ERR));
            ui.add_space(10.0);
            egui::Frame::NONE
                .fill(BG_PANEL)
                .stroke(Stroke::new(1.0_f32, BORDER_IDLE))
                .corner_radius(CornerRadius::same(3))
                .inner_margin(Margin::same(14))
                .show(ui, |ui| {
                    ui.set_width(540.0);
                    egui::ScrollArea::vertical().max_height(120.0).show(ui, |ui| {
                        ui.add(egui::Label::new(RichText::new(&err_msg).size(12.5).color(TEXT_PRIMARY)).wrap());
                    });
                });
            ui.add_space(18.0);
            ui.horizontal(|ui| {
                ui.add_space(((ui.available_width() - 450.0) * 0.5).max(0.0));
                if undertale_primary_button(ui, "RÉESSAYER", Some(proj.accent()), true, Vec2::new(145.0, 36.0)).clicked() { retry = true; }
                ui.add_space(10.0);
                if undertale_secondary_button(ui, "Options", VecIcon::BackArrow, Vec2::new(140.0, 36.0)).clicked() { back_opts = true; }
                ui.add_space(10.0);
                if undertale_secondary_button(ui, "Bibliothèque", VecIcon::LibraryGrid, Vec2::new(140.0, 36.0)).clicked() { back_home = true; }
            });
        });

        if retry {
            self.spawn_job(false, "Nouvelle tentative...", 0.05);
        } else if back_opts {
            lock_state(&self.state).current_step = Step::Options;
        } else if back_home {
            lock_state(&self.state).current_step = Step::MainSelection;
        }
    }
}
