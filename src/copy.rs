//! A copy button says "Copied", but the browser refused the copy.
use super::*;
use cues::copy::*;
use ui::*;

const ADDRESS: &str = "12 Harbour Street";
const OLD: &str = "The ring is in my coat";

#[derive(Debug)]
pub struct Story;

/// Your message in the chat, with its right edge at x = 730.
fn bubble<'a>(s: &'static str, width: f32, p: f32, edge: &'static str) -> Svgr<'a> {
    fade(
        p * 2.,
        at(
            730. - width,
            196. + 90. * (1. - p),
            svgr!(<g><rect width={width} height="82" rx="24" fill={ACCENT}/>
        <rect x="-7" y="-7" width={width + 14.} height="96" rx="30" fill="none" stroke={edge} stroke-width="6" opacity={((p - 0.6) * 2.5).max(0.)}/>
        {text(s, 28., 54., 38, "#ffffff")}</g>),
        ),
    )
}
/// The page with the address, the chat and the real content of the clipboard.
/// `hand` has the times when the address is selected and copied by hand.
fn stage<'a>(
    f: &Frame,
    [click, paste, send]: [f32; 3],
    hand: Option<[f32; 2]>,
    refused: f32,
) -> Svgr<'a> {
    let t = f.seconds();
    let smart = hand.is_some();
    let (label, color) = match (t >= click, smart) {
        (false, _) => ("Copy", ACCENT),
        (true, false) => ("Copied", GREEN),
        // The item shows its result for two seconds.
        (true, true) if t < click + 2. => ("Not copied", RED),
        _ => ("Copy", ACCENT),
    };
    let [select, copy] = hand.unwrap_or([99.; 2]);
    let chosen = go(f, select);
    let fresh = show(f, copy);
    let message = if smart { ADDRESS } else { OLD };
    let wide = if smart { 368. } else { 448. };
    let draft = t >= paste && t < send;
    let sent = spring(f, send);
    let mut path = vec![
        (click - 9., 420., 470.),
        ((click - 0.65).max(0.), 640., 340.),
    ];
    if smart {
        path.extend([(select - 0.55, 56., 344.), (select, 420., 344.)]);
    }
    path.push((paste - 0.65, 1400., 350.));
    let mut presses = vec![click, paste - 0.1];
    if smart {
        presses.push(select);
    }
    let place = svgr!(<g>
        {window(760., 400., "Harbour Bistro")}
        <g clip-path="url(#map)">
            <rect x="24" y="92" width="712" height="180" fill="#dff0e6"/>
            <path d="M24 92H330Q300 150 200 168T24 240Z" fill={SKY}/>
            <path d="M24 262L740 160M420 92L500 272M620 92L700 272M250 170L300 272" stroke="#ffffff" stroke-width="16" fill="none"/>
        </g>
        <path d="M466 222C430 176 430 128 466 128S502 176 466 222Z" fill={RED}/><circle cx="466" cy="162" r="12" fill="#ffffff"/>
        <rect x="24" y="92" width="712" height="288" rx="14" fill="none" stroke="#b9bbd6" stroke-width="3"/>
        <rect x="42" y="302" width={0.5 + 366. * chosen} height="54" rx="6" fill={SKY} opacity={if chosen > 0. { 0.8 } else { 0. }}/>
        {text(ADDRESS, 50., 343., 42, TEXT)}
        <g transform={format!("translate(610 328) scale({})", 1. - 0.05 * press(f, click))}>
            <rect x="-112" y="-36" width="224" height="72" rx="16" fill={color}/>
            <text y="13" text-anchor="middle" font-family="Inter" font-weight="700" font-size="36" fill="#ffffff">{label}</text>
        </g>
    </g>);
    let chat = svgr!(<g>
        {window(760., 400., "Ana")}
        <rect x="30" y="96" width="438" height="82" rx="24" fill="#e4e5f2"/>
        {text("Where is the dinner?", 58., 150., 38, TEXT)}
        {bubble(message, wide, sent, if smart { GREEN } else { RED })}
        <rect x="24" y="312" width="712" height="68" rx="18" fill="#ffffff" stroke={if t > paste - 0.1 { ACCENT } else { HAIR }} stroke-width="4"/>
        {if draft { text(message, 48., 359., 36, TEXT) } else { text("Message", 48., 359., 36, "#8c8da8") }}
    </g>);
    // What a paste gives now.
    let strip = svgr!(<g>
        {card(1620., 92., "#ffffff", HAIR)}
        <g transform="translate(30 20)" stroke={TEXT} stroke-width="5" fill="none" stroke-linejoin="round">
            <rect y="6" width="40" height="46" rx="6"/><rect x="11" y="-1" width="18" height="13" rx="4" fill="#ffffff"/></g>
        {text("In the clipboard", 92., 59., 36, SOFT)}
        {fade(1. - 2. * fresh, text(OLD, 400., 59., 38, TEXT))}
        {fade(2. * fresh - 1., text(ADDRESS, 400., 59., 38, GREEN))}
        <rect x="380" y="14" width="456" height="64" rx="12" fill="none" stroke={RED} stroke-width="5" opacity={refused}/>
    </g>);
    let keys = fade(
        show(f, copy - 0.45) * (1. - show(f, copy + 0.45)),
        svgr!(<g>{key("⌘", 1290., 394., 130., press(f, copy))}{key("C", 1436., 394., 130., press(f, copy))}</g>),
    );
    svgr!(<g>{place}{at(860., 0., chat)}{at(0., 428., strip)}{keys}{cursor(f, &path, &presses)}</g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let (words, from, leave, color) = if t < FIRST[0] + 0.3 {
            ("Copy the address for Ana.", -1., FIRST[0] + 0.3, TEXT)
        } else if t < FIRST[2] + 0.2 {
            (
                "The button says Copied.",
                FIRST[0] + 0.3,
                FIRST[2] + 0.2,
                TEXT,
            )
        } else if t < REFUSED {
            ("Ana gets an old note.", FIRST[2] + 0.2, REFUSED, RED)
        } else if t < CODE {
            ("The browser refused the copy.", REFUSED, CODE, RED)
        } else if t < SECOND[0] + 0.1 {
            ("Show the real result.", CODE, SECOND[0] + 0.1, TEXT)
        } else if t < HAND[0] - 0.2 {
            (
                "The button says Not copied.",
                SECOND[0] + 0.1,
                HAND[0] - 0.2,
                GREEN,
            )
        } else if t < SECOND[2] + 0.1 {
            ("Copy it by hand.", HAND[0] - 0.2, SECOND[2] + 0.1, TEXT)
        } else {
            ("Ana gets the address.", SECOND[2] + 0.1, END + 0.4, GREEN)
        };
        let words = caption(f, ctx, &[(words, from, color)], leave);
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, FIRST, None, show(f, REFUSED))
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, SECOND, Some(HAND), 0.)
        };
        let code = snippet(
            f,
            [
                "const clipboard = reatomClipboard()",
                "<button onClick={wrap(() => clipboard.copy(address))}>",
                "  {labels[clipboard()]}",
            ],
            EXTEND,
            CALL,
            &[SECOND[0]],
        );
        svgr!(<g><defs><clipPath id="map"><rect x="24" y="92" width="712" height="180" rx="14"/></clipPath></defs>
            <rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add reatomClipboard")}</g>)
    }
}
