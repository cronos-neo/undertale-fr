mod views;
mod widgets;

use self::widgets::*;
use crate::models::{lock_state, AppState, GameProject, Step, DISCORD_URL, WEBSITE_URL};
use crate::os::open_url;
use crate::engine::start_patching_process;
use egui::{
    Align, Align2, Color32, CornerRadius, FontData, FontDefinitions, FontFamily, FontId, Margin,
    Pos2, Rect, RichText, Sense, Stroke, TextureHandle, TextureOptions, Vec2,
};
use image_webp::WebPDecoder;
use std::io::Cursor;
use std::sync::{Arc, Mutex};
use std::time::Duration;

const JACKET_UT: &[u8] = include_bytes!("../../assets/capsule_ut.webp");
const JACKET_UTY: &[u8] = include_bytes!("../../assets/capsule_uty.webp");
const JACKET_RY: &[u8] = include_bytes!("../../assets/capsule_ry.webp");

const BANNER_UT: &[u8] = include_bytes!("../../assets/banner_ut.webp");
const BANNER_UTY: &[u8] = include_bytes!("../../assets/banner_uty.webp");
const BANNER_RY: &[u8] = include_bytes!("../../assets/banner_ry.webp");

const PATCHER_BG: &[u8] = include_bytes!("../../assets/patcher_bg.webp");
const TOBY_WALK: &[u8] = include_bytes!("../../assets/toby_walk.webp");
const DISCORD_ICON: &[u8] = include_bytes!("../../assets/discord.webp");
const APP_LOGO: &[u8] = include_bytes!("../../assets/patcher_logo_24.webp");
const APP_ICON_WEBP: &[u8] = include_bytes!("../../assets/patcher_logo.webp");

fn decode_webp_image(bytes: &[u8]) -> Option<egui::ColorImage> {
    let mut decoder = WebPDecoder::new(Cursor::new(bytes)).ok()?;
    let (w, h) = decoder.dimensions();
    let has_alpha = decoder.has_alpha();
    let mut raw = vec![0u8; decoder.output_buffer_size()?];
    decoder.read_image(&mut raw).ok()?;
    Some(if has_alpha {
        egui::ColorImage::from_rgba_unmultiplied([w as usize, h as usize], &raw)
    } else {
        egui::ColorImage::from_rgb([w as usize, h as usize], &raw)
    })
}

fn load_webp_tex(ctx: &egui::Context, name: &str, bytes: &[u8], nearest: bool) -> Option<TextureHandle> {
    let img = decode_webp_image(bytes)?;
    let opts = if nearest { TextureOptions::NEAREST } else { TextureOptions::LINEAR };
    Some(ctx.load_texture(name, img, opts))
}

pub fn load_window_icon() -> Option<Arc<egui::IconData>> {
    let img = decode_webp_image(APP_ICON_WEBP)?;
    let mut rgba = Vec::with_capacity(img.pixels.len() * 4);
    for p in img.pixels {
        rgba.extend_from_slice(&[p.r(), p.g(), p.b(), p.a()]);
    }
    Some(Arc::new(egui::IconData {
        rgba,
        width: img.size[0] as u32,
        height: img.size[1] as u32,
    }))
}

fn setup_undertale_style(ctx: &egui::Context) {
    let mut fonts = FontDefinitions::default();
    fonts.font_data.insert("dtm_sans".into(), Arc::new(FontData::from_static(include_bytes!("../../assets/DTM-Sans.otf"))));
    fonts.font_data.insert("dtm_mono".into(), Arc::new(FontData::from_static(include_bytes!("../../assets/DTM-Mono.otf"))));
    fonts.families.entry(FontFamily::Proportional).or_default().insert(0, "dtm_sans".into());
    fonts.families.entry(FontFamily::Monospace).or_default().insert(0, "dtm_mono".into());
    ctx.set_fonts(fonts);

    let mut style = (*ctx.global_style()).clone();
    style.visuals = egui::Visuals::dark();
    style.visuals.window_fill = BG_VOID;
    style.visuals.panel_fill = BG_VOID;
    style.visuals.extreme_bg_color = BG_INPUT;
    style.visuals.faint_bg_color = BG_ELEVATED;
    style.visuals.widgets.noninteractive.bg_fill = BG_PANEL;
    style.visuals.widgets.noninteractive.fg_stroke = Stroke::new(1.0_f32, TEXT_PRIMARY);
    style.visuals.widgets.inactive.bg_fill = BG_INPUT;
    style.visuals.widgets.inactive.bg_stroke = Stroke::new(1.0_f32, BORDER_IDLE);
    style.visuals.widgets.hovered.bg_fill = BG_ELEVATED;
    style.visuals.widgets.hovered.bg_stroke = Stroke::new(1.2_f32, BORDER_HOVER);
    style.visuals.widgets.active.bg_fill = Color32::from_rgb(28, 28, 38);
    style.visuals.selection.bg_fill = Color32::from_rgba_unmultiplied(238, 238, 245, 45);
    style.visuals.selection.stroke = Stroke::new(1.0_f32, BORDER_UNDERTALE);
    ctx.set_global_style(style);
}

pub struct PatcherApp {
    pub(super) state: Arc<Mutex<AppState>>,
    tex_bg: Option<TextureHandle>,
    tex_ut: Option<TextureHandle>,
    tex_uty: Option<TextureHandle>,
    tex_ry: Option<TextureHandle>,
    tex_banner_ut: Option<TextureHandle>,
    tex_banner_uty: Option<TextureHandle>,
    tex_banner_ry: Option<TextureHandle>,
    pub(super) tex_toby: Option<TextureHandle>,
    tex_discord: Option<TextureHandle>,
    tex_logo_24: Option<TextureHandle>,
}

impl PatcherApp {
    pub fn new(ctx: &egui::Context, state: Arc<Mutex<AppState>>) -> Self {
        setup_undertale_style(ctx);
        Self {
            state,
            tex_bg: load_webp_tex(ctx, "patcher_bg", PATCHER_BG, false),
            tex_ut: load_webp_tex(ctx, "capsule_ut", JACKET_UT, false),
            tex_uty: load_webp_tex(ctx, "capsule_uty", JACKET_UTY, false),
            tex_ry: load_webp_tex(ctx, "capsule_ry", JACKET_RY, false),
            tex_banner_ut: load_webp_tex(ctx, "banner_ut", BANNER_UT, false),
            tex_banner_uty: load_webp_tex(ctx, "banner_uty", BANNER_UTY, false),
            tex_banner_ry: load_webp_tex(ctx, "banner_ry", BANNER_RY, false),
            tex_toby: load_webp_tex(ctx, "toby_walk", TOBY_WALK, true),
            tex_discord: load_webp_tex(ctx, "discord", DISCORD_ICON, false),
            tex_logo_24: load_webp_tex(ctx, "app_logo", APP_LOGO, false),
        }
    }

    pub(super) fn capsule_tex(&self, p: GameProject) -> Option<&TextureHandle> {
        match p {
            GameProject::Undertale => self.tex_ut.as_ref(),
            GameProject::UndertaleYellow => self.tex_uty.as_ref(),
            GameProject::RedAndYellow => self.tex_ry.as_ref(),
        }
    }

    pub(super) fn banner_tex(&self, p: GameProject) -> Option<&TextureHandle> {
        match p {
            GameProject::Undertale => self.tex_banner_ut.as_ref(),
            GameProject::UndertaleYellow => self.tex_banner_uty.as_ref(),
            GameProject::RedAndYellow => self.tex_banner_ry.as_ref(),
        }
    }

    pub(super) fn spawn_job(&self, restore: bool, msg: &str, initial_progress: f32) {
        {
            let mut s = lock_state(&self.state);
            s.is_restore_mode = restore;
            s.is_patching = true;
            s.progress = initial_progress;
            s.status_message = msg.to_string();
            s.current_step = Step::Patching;
        }
        let cloned = Arc::clone(&self.state);
        std::thread::spawn(move || start_patching_process(cloned));
    }
}

impl egui_software_backend::App for PatcherApp {
    fn ui(&mut self, ui: &mut egui::Ui, _backend: &mut egui_software_backend::SoftwareBackend) {
        self.render_ui(ui);
    }
}

impl PatcherApp {
    pub(crate) fn render_ui(&mut self, ui: &mut egui::Ui) {
        let ctx = ui.ctx().clone();
        let (step, is_patching) = {
            let s = lock_state(&self.state);
            (s.current_step, s.is_patching)
        };
        if is_patching {
            ctx.request_repaint_after(Duration::from_millis(50));
        }

        // Barre supérieure
        egui::Panel::top("top_titlebar")
            .frame(
                egui::Frame::NONE
                    .fill(BG_CHROME)
                    .stroke(Stroke::new(1.0_f32, Color32::from_rgb(28, 28, 36)))
                    .inner_margin(Margin::symmetric(16, 7)),
            )
            .show_inside(ui, |ui| {
                ui.horizontal(|ui| {
                    if let Some(tex) = &self.tex_logo_24 {
                        ui.image((tex.id(), Vec2::splat(20.0)));
                        ui.add_space(8.0);
                    }
                    ui.label(RichText::new("UNDERTALE TRILOGY PATCHER").size(13.5).strong().color(TEXT_PRIMARY));
                    ui.add_space(6.0);
                    ui.label(RichText::new("• TRADUCTION FR").size(11.0).color(TEXT_MUTED));

                    let drag_w = (ui.available_width() - 80.0).max(10.0);
                    let (_r, drag_resp) = ui.allocate_exact_size(Vec2::new(drag_w, 22.0), Sense::click_and_drag());
                    if drag_resp.drag_started() || drag_resp.dragged() {
                        ui.ctx().send_viewport_cmd(egui::ViewportCommand::StartDrag);
                    }

                    ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                        let (close_rect, close_resp) = ui.allocate_exact_size(Vec2::new(28.0, 22.0), Sense::click());
                        if close_resp.hovered() { ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand); }
                        let close_bg = if close_resp.is_pointer_button_down_on() { Color32::from_rgb(155, 25, 35) } else if close_resp.hovered() { Color32::from_rgb(205, 40, 48) } else { Color32::from_rgb(18, 18, 24) };
                        ui.painter().rect_filled(close_rect, CornerRadius::same(3), close_bg);
                        ui.painter().text(close_rect.center(), Align2::CENTER_CENTER, "X", FontId::monospace(12.0), Color32::WHITE);
                        if close_resp.clicked() { ui.ctx().send_viewport_cmd(egui::ViewportCommand::Close); }

                        ui.add_space(4.0);
                        let (min_rect, min_resp) = ui.allocate_exact_size(Vec2::new(28.0, 22.0), Sense::click());
                        if min_resp.hovered() { ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand); }
                        ui.painter().rect_filled(min_rect, CornerRadius::same(3), if min_resp.hovered() { Color32::from_rgb(38, 38, 48) } else { Color32::from_rgb(18, 18, 24) });
                        ui.painter().text(min_rect.center(), Align2::CENTER_CENTER, "-", FontId::monospace(14.0), Color32::WHITE);
                        if min_resp.clicked() { ui.ctx().send_viewport_cmd(egui::ViewportCommand::Minimized(true)); }
                    });
                });
            });

        // Barre inférieure
        egui::Panel::bottom("bottom_bar")
            .frame(
                egui::Frame::NONE
                    .fill(BG_CHROME)
                    .stroke(Stroke::new(1.0_f32, Color32::from_rgb(28, 28, 36)))
                    .inner_margin(Margin::symmetric(24, 9)),
            )
            .show_inside(ui, |ui| {
                ui.horizontal(|ui| {
                    ui.label(RichText::new(format!("Undertale Trilogy Patcher v{} • Équipe Undertale FR", env!("CARGO_PKG_VERSION"))).size(12.0).color(TEXT_MUTED));
                    ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                        let (disc_rect, disc_resp) = ui.allocate_exact_size(Vec2::new(118.0, 20.0), Sense::click());
                        if disc_resp.hovered() { ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand); }
                        if disc_resp.clicked() { open_url(DISCORD_URL); }
                        let disc_col = if disc_resp.hovered() { TEXT_PRIMARY } else { TEXT_SECONDARY };
                        if let Some(dtex) = &self.tex_discord {
                            ui.painter().image(dtex.id(), Rect::from_min_size(Pos2::new(disc_rect.left() + 4.0, disc_rect.top() + 2.0), Vec2::splat(16.0)), Rect::from_min_max(Pos2::ZERO, Pos2::new(1.0, 1.0)), Color32::WHITE);
                        }
                        ui.painter().text(Pos2::new(disc_rect.left() + 26.0, disc_rect.center().y), Align2::LEFT_CENTER, "Aide & Discord", FontId::proportional(12.0), disc_col);

                        ui.add_space(14.0);
                        let (site_rect, site_resp) = ui.allocate_exact_size(Vec2::new(102.0, 20.0), Sense::click());
                        if site_resp.hovered() { ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand); }
                        if site_resp.clicked() { open_url(WEBSITE_URL); }
                        let site_col = if site_resp.hovered() { TEXT_PRIMARY } else { TEXT_SECONDARY };
                        draw_globe_icon(ui.painter(), Pos2::new(site_rect.left() + 8.0, site_rect.center().y), site_col);
                        ui.painter().text(Pos2::new(site_rect.left() + 22.0, site_rect.center().y), Align2::LEFT_CENTER, "Site officiel", FontId::proportional(12.0), site_col);
                    });
                });
            });

        // Contenu central
        egui::CentralPanel::default()
            .frame(egui::Frame::NONE.fill(BG_VOID))
            .show_inside(ui, |ui| {
                if let Some(bg) = &self.tex_bg {
                    ui.painter().image(bg.id(), ui.max_rect(), Rect::from_min_max(Pos2::ZERO, Pos2::new(1.0, 1.0)), Color32::WHITE);
                }
                egui::Frame::NONE.inner_margin(Margin::symmetric(28, 16)).show(ui, |ui| {
                    ui.horizontal(|ui| {
                        let heading = match step {
                            Step::MainSelection => "CHOISISSEZ VOTRE JEU",
                            Step::Options => "CONFIGURATION DE L'INSTALLATION",
                            Step::Patching => "INSTALLATION EN COURS",
                            Step::Success => "INSTALLATION TERMINÉE",
                            Step::Error => "RAPPORT D'INSTALLATION",
                        };
                        let col = if step == Step::Error { STATUS_ERR } else { TEXT_PRIMARY };
                        ui.label(RichText::new(heading).size(15.0).strong().color(col));
                        ui.with_layout(egui::Layout::right_to_left(Align::Center), |ui| {
                            ui.allocate_ui_with_layout(Vec2::new(360.0, 20.0), egui::Layout::right_to_left(Align::Center), |ui| {
                                ui.with_layout(egui::Layout::left_to_right(Align::Center), |ui| draw_step_header(ui, step));
                            });
                        });
                    });
                    ui.add_space(8.0);
                    ui.separator();
                    ui.add_space(12.0);
                    match step {
                        Step::MainSelection => self.render_main_selection(ui),
                        Step::Options => self.render_options(ui),
                        Step::Patching => self.render_patching(ui, &ctx),
                        Step::Success => self.render_success(ui),
                        Step::Error => self.render_error(ui),
                    }
                });
            });
    }
}
