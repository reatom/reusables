//! Pay seems to do nothing, because the empty field is above the screen.
use super::*;
use cues::scroll::*;
use ui::*;

const FIELDS: [(&str, &str); 8] = [
    ("Full name", "Mia Novak"),
    ("Street", ""),
    ("City", "Riga"),
    ("Postcode", "LV-1010"),
    ("Phone", "+1 555 0100"),
    ("Delivery", "Friday, 18:00"),
    ("Card number", "4242 4242 4242 4242"),
    ("Expires", "08/29"),
];
const STREET: &str = "Lime Street 8";
const PITCH: f32 = 150.;
/// The window shows `VIEW` of a page that is `PAGE` high.
const VIEW: f32 = 448.;
const PAGE: f32 = 1390.;
/// The scale of the whole page beside the window.
const SMALL: f32 = 520. / PAGE;

#[derive(Debug)]
pub struct Story;

/// The whole form. `state` is the color of the street field.
fn page<'a>(letters: usize, state: &'static str, failed: f32, caret: f32, down: f32) -> Svgr<'a> {
    let rows: Vec<_> = FIELDS
        .into_iter()
        .enumerate()
        .map(|(i, (label, value))| {
            let street = i == 1;
            let edge = if street { state } else { HAIR };
            let value = if street { &STREET[..letters] } else { value };
            let extra = if street {
                svgr!(<g>
                    {fade(failed, text("Enter a street", 780., 30., 32, RED))}
                    <rect x={29. + letters as f32 * 23.4} y="66" width="4" height="46" fill={ACCENT} opacity={caret}/>
                </g>)
            } else {
                Svgr::empty()
            };
            at(40., 30. + PITCH * i as f32, svgr!(<g>
                {text(label, 0., 30., 32, SOFT)}
                <rect y="46" width="980" height="84" rx="14" fill="#ffffff" stroke={edge} stroke-width={if edge == HAIR { 3. } else { 6. }}/>
                {mono(value, 26., 102., 39, TEXT)}{extra}
            </g>))
        })
        .collect();
    svgr!(<g>
        <rect width="1060" height={PAGE} fill="#fbfbfe"/>{rows}
        <g transform={format!("translate(530 {}) scale({})", 1298., 1. - 0.03 * down)}>
            <rect x="-490" y="-48" width="980" height="96" rx="18" fill={ACCENT}/>
            <rect x="-490" y="-48" width="980" height="96" rx="18" fill={NIGHT} opacity={0.35 * down}/>
            <text y="15" text-anchor="middle" font-family="Inter" font-weight="700" font-size="42" fill="#ffffff">"Pay"</text>
        </g>
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < PAY[0] + 0.3 {
            caption(f, ctx, &[("A long order form.", -1., TEXT)], PAY[0] + 0.3)
        } else if t < MAP {
            caption(f, ctx, &[("Pay does nothing.", PAY[0] + 0.3, RED)], MAP)
        } else if t < CODE {
            caption(f, ctx, &[("The error is off the screen.", MAP, RED)], CODE)
        } else if t < PAY_2 {
            caption(f, ctx, &[("Go to the first error.", CODE, TEXT)], PAY_2)
        } else if t < TYPING - 0.1 {
            caption(
                f,
                ctx,
                &[("Pay finds the empty field.", PAY_2, GREEN)],
                TYPING - 0.1,
            )
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Type it, press Enter.", TYPING - 0.1, TEXT),
                    ("Paid.", ENTER + 0.1, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let map = go(f, MAP);
        // The extension puts the middle of the field in the middle of the view.
        let bottom = PAGE - VIEW;
        let field = 30. + PITCH + 88. - VIEW / 2.;
        let scroll = mix(bottom * glide(f, DOWN), field, go(f, PAY_2 + 0.1));
        let letters = typed(f, TYPING, 0.125, STREET.len());
        let down: f32 = PAY.iter().chain([&PAY_2]).map(|p| press(f, *p)).sum();
        let state = if t < PAY[0] {
            HAIR
        } else if letters == 0 {
            RED
        } else if t < ENTER {
            ACCENT
        } else {
            GREEN
        };
        let failed = show(f, PAY[0]) * (1. - show(f, TYPING));
        let blink = (t * 1.8).fract() < 0.6 || (TYPING..TYPING + 1.7).contains(&t);
        let caret = if t > FOCUS && t < ENTER && blink {
            1.
        } else {
            0.
        };
        let paid = show(f, ENTER + 0.1);
        let pointer = cursor(
            f,
            &[
                (0., 1130., 330.),
                (PAY[0] - 0.7, 620., 440.),
                (PAY_2 + 0.9, 1010., 474.),
            ],
            &[PAY[0], PAY[1], PAY[2], PAY_2],
        );
        let window = svgr!(<g>
            {card(1060., 520., "#fbfbfe", HAIR)}
            <g clip-path="url(#view)">
                <g transform={Transform::translate(0., 72. - scroll)}>{page(letters, state, failed, caret, down)}</g>
                <rect width="1060" height="72" fill="#e4e5f2"/>
                <rect width="1060" height="72" fill={GREEN} opacity={paid}/>
                {fade(1. - paid, bold("Checkout", 40., 49., 36, TEXT))}
                {fade(paid, bold("Paid", 92., 49., 36, "#ffffff"))}{tick(58., 36., 36., paid, "#ffffff")}
                <rect x="1044" y={80. + scroll / PAGE * 432.} width="8" height={VIEW / PAGE * 432.} rx="4" fill="#b9bbd6"/>
            </g>
            <rect width="1060" height="520" rx="22" fill="none" stroke={HAIR} stroke-width="2"/>
            {fade(1. - show(f, TYPING), pointer)}
        </g>);
        // The whole page, with the part that the window shows.
        let part = scroll * SMALL;
        let whole = svgr!(<g>
            <g clip-path="url(#sheet)">
                <g transform={format!("scale({SMALL})")}>{page(letters, state, failed, caret, 0.)}</g>
                <path d={format!("M0 0H397V{part}H0ZM0 {}H397V520H0Z", part + VIEW * SMALL)} fill="#c9cae0" opacity="0.5"/>
            </g>
            <rect width="396.500" height="520" rx="12" fill="none" stroke={HAIR} stroke-width="3"/>
            <rect x="15" y={(PITCH + 76.) * SMALL} width="367" height="31.500" rx="5" fill={RED} fill-opacity={0.25 * failed} stroke={state} stroke-width="5"/>
            <rect x="-10" y={part} width="416.500" height={VIEW * SMALL} rx="10" fill="none" stroke={ACCENT} stroke-width="7"/>
        </g>);
        let enter = fade(
            show(f, ENTER - 0.6),
            key("↵", 890., 380., 130., press(f, ENTER)),
        );
        let code = snippet(
            f,
            [
                "const order = reatomForm(fields, { onSubmit: pay })",
                "  .extend(withFormScrollToError(() => root))",
                "<input aria-invalid={!!street.validation().error} />",
            ],
            EXTEND,
            CALL,
            &[PAY_2, FOCUS],
        );
        svgr!(<g><defs>
                <clipPath id="view"><rect width="1060" height="520" rx="22"/></clipPath>
                <clipPath id="sheet"><rect width="396.500" height="520" rx="12"/></clipPath>
            </defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>
                {fade(map, at(1160. + 120. * (1. - map), 0., whole))}
                {at(280. * (1. - map), 0., svgr!(<g>{window}{enter}</g>))}
            </g>))}
            {finish(f, END, "npx jsrepo add withFormScrollToError")}</g>)
    }
}
