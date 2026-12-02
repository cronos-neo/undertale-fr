use egui::{
    Align, Color32, CornerRadius, FontId, Pos2, Rect, RichText, Sense, Stroke, StrokeKind, Vec2,
};

use crate::models::Step;

pub const BG_VOID: Color32 = Color32::from_rgb(9, 9, 13);
pub const BG_CHROME: Color32 = Color32::from_rgb(10, 10, 14);
pub const BG_PANEL: Color32 = Color32::from_rgb(14, 14, 19);
pub const BG_INPUT: Color32 = Color32::from_rgb(10, 10, 15);
pub const BG_ELEVATED: Color32 = Color32::from_rgb(22, 22, 30);
pub const BORDER_IDLE: Color32 = Color32::from_rgb(42, 42, 54);
pub const BORDER_HOVER: Color32 = Color32::from_rgb(148, 148, 170);
pub const BORDER_UNDERTALE: Color32 = Color32::from_rgb(238, 238, 245);
pub const TEXT_PRIMARY: Color32 = Color32::from_rgb(245, 245, 250);
pub const TEXT_SECONDARY: Color32 = Color32::from_rgb(168, 168, 184);
pub const TEXT_MUTED: Color32 = Color32::from_rgb(112, 112, 128);
pub const ACCENT_GOLD: Color32 = Color32::from_rgb(244, 200, 75);
pub const STATUS_ERR: Color32 = Color32::from_rgb(235, 85, 85);

#[derive(Clone, Copy)]
pub enum VecIcon {
    None,
    BackArrow,
    LibraryGrid,
    Folder,
    Zip,
}

pub fn draw_pixel_heart(painter: &egui::Painter, center: Pos2, color: Color32) {
    const CELL: f32 = 2.0;
    const ROWS: [&str; 7] = [
        ".XX.XX.", "XXXXXXX", "XXXXXXX", "XXXXXXX", ".XXXXX.", "..XXX..", "...X...",
    ];
    let ox = (center.x - 7.0).round();
    let oy = (center.y - 7.0).round();
    for (y, row) in ROWS.iter().enumerate() {
        for (x, ch) in row.bytes().enumerate() {
            if ch == b'X' {
                painter.rect_filled(
                    Rect::from_min_size(
                        Pos2::new(ox + x as f32 * CELL, oy + y as f32 * CELL),
                        Vec2::splat(CELL),
                    ),
                    CornerRadius::ZERO,
                    color,
                );
            }
        }
    }
}

/// Étoile de sauvegarde Undertale (pixel-art dorée pour écran de fin / statut)
pub fn draw_save_star(painter: &egui::Painter, center: Pos2, color: Color32, scale: f32) {
    const ROWS: [&str; 9] = [
        "....X....",
        "....X....",
        "..X.X.X..",
        "...XXX...",
        "XXXXXXXXX",
        "...XXX...",
        "..X.X.X..",
        "....X....",
        "....X....",
    ];
    let ox = (center.x - 4.5 * scale).round();
    let oy = (center.y - 4.5 * scale).round();
    for (y, row) in ROWS.iter().enumerate() {
        for (x, ch) in row.bytes().enumerate() {
            if ch == b'X' {
                painter.rect_filled(
                    Rect::from_min_size(
                        Pos2::new(ox + x as f32 * scale, oy + y as f32 * scale),
                        Vec2::splat(scale),
                    ),
                    CornerRadius::ZERO,
                    color,
                );
            }
        }
    }
}

pub fn draw_vector_icon(painter: &egui::Painter, icon: VecIcon, center: Pos2, color: Color32) {
    let cx = center.x.round();
    let cy = center.y.round();
    let s = Stroke::new(1.5_f32, color);
    match icon {
        VecIcon::None => {}
        VecIcon::BackArrow => {
            painter.line_segment([Pos2::new(cx - 5.0, cy), Pos2::new(cx + 5.0, cy)], s);
            painter.line_segment([Pos2::new(cx - 5.0, cy), Pos2::new(cx - 1.0, cy - 4.0)], s);
            painter.line_segment([Pos2::new(cx - 5.0, cy), Pos2::new(cx - 1.0, cy + 4.0)], s);
        }
        VecIcon::LibraryGrid => {
            for (dx, dy) in [(-5.0, -5.0), (1.0, -5.0), (-5.0, 1.0), (1.0, 1.0)] {
                painter.rect_stroke(
                    Rect::from_min_size(Pos2::new(cx + dx, cy + dy), Vec2::splat(4.0)),
                    CornerRadius::same(1),
                    Stroke::new(1.2_f32, color),
                    StrokeKind::Inside,
                );
            }
        }
        VecIcon::Folder => {
            let body = Rect::from_min_size(Pos2::new(cx - 6.0, cy - 3.0), Vec2::new(12.0, 8.0));
            let tab = Rect::from_min_size(Pos2::new(cx - 6.0, cy - 5.0), Vec2::new(6.0, 2.5));
            painter.rect_stroke(body, CornerRadius::same(1), Stroke::new(1.2_f32, color), StrokeKind::Inside);
            painter.rect_filled(tab, CornerRadius::same(1), color);
        }
        VecIcon::Zip => {
            let box_r = Rect::from_center_size(Pos2::new(cx, cy), Vec2::new(10.0, 12.0));
            painter.rect_stroke(box_r, CornerRadius::same(1), Stroke::new(1.2_f32, color), StrokeKind::Inside);
            for dy in [-3.0, 0.0, 3.0] {
                painter.rect_filled(
                    Rect::from_center_size(Pos2::new(cx, cy + dy), Vec2::new(3.0, 1.5)),
                    CornerRadius::ZERO,
                    color,
                );
            }
        }
    }
}

pub fn draw_globe_icon(painter: &egui::Painter, center: Pos2, color: Color32) {
    let c = Pos2::new(center.x.round(), center.y.round());
    let stroke = Stroke::new(1.1_f32, color);
    painter.circle_stroke(c, 6.0, stroke);
    painter.line_segment([Pos2::new(c.x - 6.0, c.y), Pos2::new(c.x + 6.0, c.y)], stroke);
    painter.line_segment([Pos2::new(c.x, c.y - 6.0), Pos2::new(c.x, c.y + 6.0)], stroke);
    painter.rect_stroke(
        Rect::from_center_size(c, Vec2::new(5.5, 11.0)),
        CornerRadius::same(3),
        Stroke::new(0.9_f32, color),
        StrokeKind::Inside,
    );
}

pub fn draw_undertale_checkbox(
    ui: &mut egui::Ui,
    checked: &mut bool,
    label: &str,
    enabled: bool,
) {
    let g = ui.painter().layout_no_wrap(
        label.to_string(),
        FontId::proportional(12.0),
        if enabled { TEXT_PRIMARY } else { TEXT_MUTED },
    );
    let total_w = 22.0 + g.size().x + 4.0;
    let (rect, resp) = ui.allocate_exact_size(
        Vec2::new(total_w, 22.0),
        if enabled { Sense::click() } else { Sense::hover() },
    );
    let is_h = enabled && resp.hovered();
    if is_h {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }
    if enabled && resp.clicked() {
        *checked = !*checked;
    }

    let box_rect = Rect::from_min_size(Pos2::new(rect.left(), rect.center().y - 7.0), Vec2::splat(14.0));
    let bg = if !enabled {
        Color32::from_rgb(12, 12, 16)
    } else if is_h {
        Color32::from_rgb(26, 26, 36)
    } else {
        BG_INPUT
    };
    let border = if !enabled {
        Color32::from_rgb(35, 35, 45)
    } else if *checked {
        ACCENT_GOLD
    } else if is_h {
        BORDER_UNDERTALE
    } else {
        BORDER_IDLE
    };

    ui.painter().rect_filled(box_rect, CornerRadius::same(2), bg);
    ui.painter().rect_stroke(box_rect, CornerRadius::same(2), Stroke::new(1.2_f32, border), StrokeKind::Inside);

    if *checked {
        let s = Stroke::new(1.8_f32, if enabled { ACCENT_GOLD } else { TEXT_MUTED });
        ui.painter().line_segment(
            [Pos2::new(box_rect.left() + 3.0, box_rect.center().y), Pos2::new(box_rect.left() + 5.8, box_rect.bottom() - 3.0)],
            s,
        );
        ui.painter().line_segment(
            [Pos2::new(box_rect.left() + 5.8, box_rect.bottom() - 3.0), Pos2::new(box_rect.right() - 2.8, box_rect.top() + 3.2)],
            s,
        );
    }

    ui.painter().galley(
        Pos2::new(box_rect.right() + 8.0, rect.center().y - g.size().y * 0.5),
        g,
        if !enabled { TEXT_MUTED } else if is_h || *checked { TEXT_PRIMARY } else { TEXT_SECONDARY },
    );
}

pub fn undertale_primary_button(
    ui: &mut egui::Ui,
    text: &str,
    soul_color: Option<Color32>,
    enabled: bool,
    size: Vec2,
) -> egui::Response {
    let (rect, response) = ui.allocate_exact_size(
        size,
        if enabled { Sense::click() } else { Sense::hover() },
    );
    let is_h = enabled && response.hovered();
    let is_down = enabled && response.is_pointer_button_down_on();
    if is_h {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }

    let draw_rect = if is_down { rect.translate(Vec2::new(0.0, 1.0)) } else { rect };
    let bg = if !enabled {
        Color32::from_rgb(13, 13, 17)
    } else if is_down || is_h {
        Color32::from_rgb(28, 28, 40)
    } else {
        Color32::from_rgb(14, 14, 21)
    };
    let border = if !enabled {
        Color32::from_rgb(44, 44, 54)
    } else if is_h {
        ACCENT_GOLD
    } else {
        Color32::from_rgb(225, 225, 238)
    };
    let text_col = if !enabled {
        Color32::from_rgb(90, 90, 104)
    } else if is_h {
        ACCENT_GOLD
    } else {
        Color32::WHITE
    };

    ui.painter().rect_filled(draw_rect, CornerRadius::same(3), bg);
    ui.painter().rect_stroke(
        draw_rect,
        CornerRadius::same(3),
        Stroke::new(if is_h { 2.0_f32 } else { 1.6_f32 }, border),
        StrokeKind::Inside,
    );

    let font = FontId::proportional(if size.y >= 40.0 { 13.5 } else { 12.5 });
    let galley = ui.painter().layout_no_wrap(text.to_string(), font, text_col);
    let heart_w = if soul_color.is_some() { 22.0 } else { 0.0 };
    let start_x = draw_rect.center().x - (galley.size().x + heart_w) * 0.5;

    if let Some(soul) = soul_color {
        let h_col = if !enabled {
            Color32::from_rgb(80, 80, 92)
        } else {
            soul
        };
        draw_pixel_heart(ui.painter(), Pos2::new(start_x + 7.0, draw_rect.center().y), h_col);
    }

    ui.painter().galley(
        Pos2::new(start_x + heart_w, draw_rect.center().y - galley.size().y * 0.5),
        galley,
        text_col,
    );
    response
}

pub fn undertale_secondary_button(
    ui: &mut egui::Ui,
    text: &str,
    icon: VecIcon,
    size: Vec2,
) -> egui::Response {
    let (rect, response) = ui.allocate_exact_size(size, Sense::click());
    let is_h = response.hovered();
    let is_down = response.is_pointer_button_down_on();
    if is_h {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }

    let draw_rect = if is_down { rect.translate(Vec2::new(0.0, 1.0)) } else { rect };
    let bg = if is_h { Color32::from_rgb(26, 26, 36) } else { Color32::from_rgb(16, 16, 23) };
    let border = if is_h { BORDER_UNDERTALE } else { BORDER_IDLE };
    let text_col = if is_h { TEXT_PRIMARY } else { TEXT_SECONDARY };

    ui.painter().rect_filled(draw_rect, CornerRadius::same(3), bg);
    ui.painter().rect_stroke(
        draw_rect,
        CornerRadius::same(3),
        Stroke::new(if is_h { 1.4_f32 } else { 1.0_f32 }, border),
        StrokeKind::Inside,
    );

    let g = ui.painter().layout_no_wrap(text.to_string(), FontId::proportional(12.2), text_col);
    let icon_w = if matches!(icon, VecIcon::None) { 0.0 } else { 19.0 };
    let start_x = draw_rect.center().x - (g.size().x + icon_w) * 0.5;
    if !matches!(icon, VecIcon::None) {
        draw_vector_icon(ui.painter(), icon, Pos2::new(start_x + 6.0, draw_rect.center().y), text_col);
    }
    ui.painter().galley(
        Pos2::new(start_x + icon_w, draw_rect.center().y - g.size().y * 0.5),
        g,
        text_col,
    );
    response
}

pub fn draw_option_card(
    ui: &mut egui::Ui,
    title: &str,
    desc: &str,
    selected: bool,
    soul_color: Color32,
    size: Vec2,
) -> egui::Response {
    let (rect, response) = ui.allocate_exact_size(size, Sense::click());
    let is_h = response.hovered();
    if is_h {
        ui.ctx().set_cursor_icon(egui::CursorIcon::PointingHand);
    }

    let bg = if selected {
        Color32::from_rgb(20, 20, 29)
    } else if is_h {
        Color32::from_rgb(18, 18, 25)
    } else {
        Color32::from_rgb(12, 12, 17)
    };
    let border = if selected {
        BORDER_UNDERTALE
    } else if is_h {
        BORDER_HOVER
    } else {
        BORDER_IDLE
    };

    ui.painter().rect_filled(rect, CornerRadius::same(3), bg);
    ui.painter().rect_stroke(
        rect,
        CornerRadius::same(3),
        Stroke::new(if selected { 1.8_f32 } else { 1.0_f32 }, border),
        StrokeKind::Inside,
    );

    let indicator_pos = Pos2::new(rect.left() + 22.0, rect.center().y);
    if selected {
        draw_pixel_heart(ui.painter(), indicator_pos, soul_color);
    } else {
        ui.painter().circle_stroke(
            indicator_pos,
            5.0,
            Stroke::new(1.2_f32, if is_h { TEXT_SECONDARY } else { TEXT_MUTED }),
        );
    }

    let text_x = rect.left() + 42.0;
    let title_col = if selected { TEXT_PRIMARY } else { Color32::from_rgb(212, 212, 224) };
    let tg = ui.painter().layout_no_wrap(title.to_string(), FontId::proportional(13.2), title_col);
    ui.painter().galley(Pos2::new(text_x, rect.top() + 8.0), tg, title_col);

    let dg = ui.painter().layout_no_wrap(desc.to_string(), FontId::proportional(11.4), TEXT_SECONDARY);
    ui.painter().galley(Pos2::new(text_x, rect.top() + 27.0), dg, TEXT_SECONDARY);

    response
}

pub fn draw_progress_bar(ui: &mut egui::Ui, progress: f32) {
    let (rect, _) = ui.allocate_exact_size(Vec2::new(500.0, 20.0), Sense::hover());
    let clamped = progress.clamp(0.0, 1.0);
    ui.painter().rect_filled(rect, CornerRadius::same(2), Color32::from_rgb(8, 8, 12));
    ui.painter().rect_stroke(
        rect,
        CornerRadius::same(2),
        Stroke::new(1.5_f32, BORDER_UNDERTALE),
        StrokeKind::Inside,
    );
    if clamped > 0.005 {
        let inner = rect.shrink(3.0);
        ui.painter().rect_filled(
            Rect::from_min_size(inner.min, Vec2::new((inner.width() * clamped).max(4.0), inner.height())),
            CornerRadius::same(1),
            ACCENT_GOLD,
        );
    }
}

pub fn draw_undertale_dialog_box<R>(
    ui: &mut egui::Ui,
    size: Vec2,
    border_col: Color32,
    add_contents: impl FnOnce(&mut egui::Ui) -> R,
) -> R {
    let avail = ui.available_rect_before_wrap();
    let box_rect = Rect::from_center_size(avail.center(), size);
    ui.painter().rect_filled(
        box_rect.translate(Vec2::new(0.0, 6.0)).expand(2.0),
        CornerRadius::same(4),
        Color32::from_rgba_unmultiplied(0, 0, 0, 120),
    );
    ui.painter().rect_filled(box_rect, CornerRadius::same(3), Color32::from_rgb(8, 8, 12));
    ui.painter().rect_stroke(
        box_rect,
        CornerRadius::same(3),
        Stroke::new(2.0_f32, border_col),
        StrokeKind::Inside,
    );

    let mut inner = ui.new_child(
        egui::UiBuilder::new()
            .max_rect(box_rect.shrink(26.0))
            .layout(egui::Layout::top_down(Align::Center)),
    );
    add_contents(&mut inner)
}

pub fn draw_step_header(ui: &mut egui::Ui, current: Step) {
    let steps = [
        ("1. Bibliothèque", matches!(current, Step::MainSelection)),
        ("2. Options", matches!(current, Step::Options)),
        ("3. Installation", matches!(current, Step::Patching)),
        ("4. Terminé", matches!(current, Step::Success | Step::Error)),
    ];

    ui.with_layout(egui::Layout::left_to_right(Align::Center), |ui| {
        for (i, (name, is_active)) in steps.iter().enumerate() {
            let col = if *is_active { ACCENT_GOLD } else { TEXT_MUTED };
            let rt = RichText::new(*name).size(11.5).color(col);
            ui.label(if *is_active { rt.strong() } else { rt });
            if i < steps.len() - 1 {
                ui.label(RichText::new("›").size(11.0).color(Color32::from_rgb(68, 68, 84)));
            }
        }
    });
}
