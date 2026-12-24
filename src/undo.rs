//! A drawing is cleared by mistake. One extension brings it back.
use super::*;
use cues::undo::*;
use ui::*;

#[derive(Debug)]
pub struct Story;

/// The editor. `roof` is 0 beside the house and 1 on it.
fn editor<'a>(roof: f32, full: f32, clear: f32, ghost: f32) -> Svgr<'a> {
    let house = svgr!(<g>
        <circle cx="1130" cy="165" r="62" fill="#f2b632"/>
        <rect x="560" y="290" width="330" height="230" fill="#e4e5f2" stroke={TEXT} stroke-width="5"/>
        <rect x="620" y="370" width="84" height="150" fill={ACCENT}/>
        <rect x="750" y="350" width="90" height="80" fill="#9cc4ff" stroke={TEXT} stroke-width="5"/>
        <path d="M300 520L336 400L372 520Z" fill="#3a9b77"/><path d="M390 520L436 360L482 520Z" fill="#087053"/>
        <path d="M200 520H1300" stroke={TEXT} stroke-width="5"/>
        <path d="M-205 150L0 0L205 150Z" transform="translate(725 142)" fill="none" stroke={ACCENT} stroke-width="4" stroke-dasharray="12 10" opacity={ghost}/>
        <g transform={Transform::translate(mix(1130., 725., roof), mix(330., 142., roof))}>
            <path d="M-205 150L0 0L205 150Z" fill="#d9536a" stroke={TEXT} stroke-width="5" stroke-linejoin="round"/>
        </g>
    </g>);
    svgr!(<g>
        {card(1620., 720., "#ffffff", HAIR)}
        {fade(full, zoom(725., 350., 0.94 + 0.06 * full, house))}
        <path d="M1370 1V719" stroke={HAIR} stroke-width="2"/>
        <rect x="1400" y="40" width="190" height="84" rx="16" fill="#f1f2fa"/>
        {text("Copy", 1451., 94., 34, TEXT)}
        <rect x="1400" y="146" width="190" height="84" rx="16" fill="#f1f2fa"/>
        <rect x="1400" y="146" width="190" height="84" rx="16" fill={RED} opacity={clear}/>
        {text("Clear", 1450., 200., 34, if clear > 0.5 { "#ffffff" } else { TEXT })}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < CLEAR - 0.1 {
            caption(
                f,
                ctx,
                &[("The last piece goes on.", -1., TEXT)],
                CLEAR - 0.1,
            )
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[
                    ("One wrong click.", CLEAR, TEXT),
                    ("⌘Z does nothing.", 2.7, RED),
                ],
                CODE,
            )
        } else if t < UNDO {
            caption(f, ctx, &[("Add undo to the atom.", CODE, TEXT)], UNDO)
        } else if t < UNDO_DRAG - 0.3 {
            caption(
                f,
                ctx,
                &[("⌘Z brings it back.", UNDO, GREEN)],
                UNDO_DRAG - 0.3,
            )
        } else {
            caption(
                f,
                ctx,
                &[("One drag is one step.", UNDO_DRAG, GREEN)],
                END + 0.4,
            )
        };
        let roof = go(f, DRAG) - go(f, UNDO_DRAG) + go(f, REDO);
        let full = 1. - show(f, CLEAR) + spring(f, UNDO);
        let hot = show(f, CLEAR - 0.2) * (1. - show(f, CLEAR + 0.4));
        let ghost = show(f, UNDO_DRAG + 0.2) * (1. - show(f, REDO + 0.2));
        // The code card opens between the caption and the editor.
        let open = go(f, CODE - 0.2);
        let y = mix(262., 510., open);
        let pointer = cursor(
            f,
            &[
                (0., 1290., 690.),
                (DRAG, 885., 502.),
                (CLEAR - 0.7, 1650., 462.),
            ],
            &[DRAG, CLEAR],
        );
        let again = show(f, UNDO - 0.6);
        let first = show(f, 2.4) * (1. - show(f, CODE - 0.3));
        let down: f32 = [2.75, 3.25, 3.75, UNDO, UNDO_DRAG, REDO]
            .iter()
            .map(|h| press(f, *h))
            .sum();
        let shift = show(f, REDO - 0.5);
        // Over the empty drawing first, then beside the line that they call.
        let (kx, ky) = if t < CODE {
            (875. - 1190., 540.)
        } else {
            (210., 286.)
        };
        let keys = fade(
            first + again,
            svgr!(<g>
            {fade(shift, key("⇧", kx + 1040., ky, 130., down))}
            {key("⌘", kx + 1190., ky, 130., down)}{key("Z", kx + 1340., ky, 130., down)}</g>),
        );
        let code = snippet(
            f,
            [
                "const drawing = atom(shapes, 'drawing')",
                "  .extend(withUndo({ groupMs: 500 }))",
                if t < REDO {
                    "drawing.undo()"
                } else {
                    "drawing.redo()"
                },
            ],
            EXTEND,
            CALL,
            &[UNDO, UNDO_DRAG, REDO],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, y, editor(roof, full, hot, ghost))}
            {fade(1. - show(f, CODE - 0.3), pointer)}{keys}
            {finish(f, END, "npx jsrepo add withUndo")}</g>)
    }
}
