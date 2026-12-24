//! A shared shopping list is old when you come back to its tab.
use super::*;
use cues::refetch::*;
use ui::*;

const ITEMS: [&str; 3] = ["Milk", "Bread", "Eggs"];

#[derive(Debug)]
pub struct Story;

fn milk<'a>(p: f32, x: f32, y: f32) -> Svgr<'a> {
    fade(
        p * 3.,
        at(
            x,
            y - 260. * (1. - p),
            svgr!(<g stroke={TEXT} stroke-width="5" stroke-linejoin="round">
        <path d="M0 0L22 -44H88L110 0Z" fill="#e4e5f2"/><rect x="22" y="-62" width="66" height="18" fill={SKY}/>
        <rect width="110" height="140" fill="#ffffff"/><path d="M0 84Q28 62 55 84T110 84V140H0Z" fill={SKY}/>
    </g>),
        ),
    )
}
fn bread<'a>(p: f32, x: f32, y: f32) -> Svgr<'a> {
    fade(
        p * 3.,
        at(
            x,
            y - 260. * (1. - p),
            svgr!(<g stroke={TEXT} stroke-width="5" stroke-linejoin="round" stroke-linecap="round">
        <path d="M14 100V56C-16 36 4 0 42 0H128C166 0 186 36 156 56V100Z" fill="#e0a458"/>
        <path d="M58 22L48 46M92 22L82 46M126 22L116 46" fill="none"/>
    </g>),
        ),
    )
}
/// One item. `done` goes from 0 to 1 when somebody buys it.
fn row<'a>(name: &'static str, y: f32, done: f32, color: &'static str) -> Svgr<'a> {
    let width = name.len() as f32 * 27.;
    at(
        40.,
        y,
        svgr!(<g>
        <rect width="60" height="60" rx="14" fill="#ffffff" stroke="#b9bbd6" stroke-width="4"/>
        <rect width="60" height="60" rx="14" fill={color} opacity={done}/>
        {tick(30., 30., 40., done, "#ffffff")}
        {fade(1. - 0.55 * done, text(name, 88., 48., 50, TEXT))}
        <rect x="84" y="30" width={0.5 + width * done} height="5" rx="2.500" fill={TEXT} opacity={0.7 * done}/>
    </g>),
    )
}
/// Your window and the phone of Ana. `fresh` is when your list loads again.
fn stage<'a>(f: &Frame, [leave, buy, back, tap]: [f32; 4], fresh: Option<f32>) -> Svgr<'a> {
    let away = show(f, leave) * (1. - show(f, back));
    let hers = spring(f, buy).min(1.);
    let loaded = fresh.map_or(0., |at| show(f, at));
    let mine = show(f, tap);
    // Without fresh data you buy the milk again.
    let twice = fresh.is_none();
    let ticks = if twice {
        [mine, 0., 0.]
    } else {
        [loaded, mine, 0.]
    };
    let bought = show(f, buy);
    let clash = if twice { show(f, tap + 0.5) } else { 0. };
    let list = |ticks: [f32; 3], color: &'static str| -> Vec<Svgr<'a>> {
        (0..3)
            .map(|i| row(ITEMS[i], 122. + 124. * i as f32, ticks[i], color))
            .collect()
    };
    let load = fresh.map_or(0., |at| {
        ((f.seconds() - back - 0.05) / (at - back)).clamp(0., 1.)
    });
    let drop = spring(f, tap + 0.1);
    let news: Vec<_> = [560., 500., 530., 300.]
        .into_iter()
        .enumerate()
        .map(|(i, w)| svgr!(<rect x="440" y={196. + 62. * i as f32} width={w} height="24" rx="12" fill="#d4d5e7"/>))
        .collect();
    let tap_y = if twice { 156. } else { 280. };
    let pointer = cursor(
        f,
        &[
            (leave - 9., 700., 330.),
            (leave - 0.6, 480., 48.),
            (back - 0.6, 180., 48.),
            (tap - 0.7, 76., tap_y),
        ],
        &[leave, back, tap],
    );
    // A finger on the phone: it comes down, then a ring opens.
    let finger = show(f, buy - 0.35) * (1. - show(f, buy + 0.2));
    let ring = show(f, buy);
    let touch = fade(
        finger,
        svgr!(<g transform="translate(70 152)"><circle r={60. - 22. * show(f, buy - 0.35)} fill={ACCENT} opacity="0.35"/>
            <circle r={38. + 40. * ring} fill="none" stroke={ACCENT} stroke-width="5" opacity={1. - ring}/></g>),
    );
    svgr!(<g>
        {card(1060., 520., "#ffffff", HAIR)}
        <path d="M1 72V23Q1 1 23 1H1037Q1059 1 1059 23V72Z" fill="#e4e5f2"/>
        <rect x={mix(16., 332., away)} y="12" width={mix(304., 190., away)} height="72" rx="14" fill="#ffffff"/>
        <rect x="1" y="72" width="1058" height="14" fill="#ffffff"/>
        {text("Shopping list", 50., 55., 36, if away < 0.5 { TEXT } else { SOFT })}
        {text("News", 380., 55., 36, if away < 0.5 { SOFT } else { TEXT })}
        {fade(1. - away, svgr!(<g>
            {list(ticks, if twice { RED } else { GREEN })}
            <path d="M640 440H1010" stroke={HAIR} stroke-width="6" stroke-linecap="round"/>
            {if twice { milk(drop, 770., 296.) } else { bread(drop, 740., 336.) }}
            {fade(mine, text(if twice { "You buy milk" } else { "You buy bread" }, 720., 488., 32, SOFT))}
        </g>))}
        {fade(away, svgr!(<g><rect x="60" y="130" width="330" height="330" rx="18" fill="#e4e5f2"/>
            <path d="M60 400L170 270L250 350L310 300L390 380V442Q390 460 372 460H78Q60 460 60 442Z" fill="#b9bbd6"/>
            <circle cx="310" cy="210" r="34" fill="#ffffff"/>
            <rect x="440" y="130" width="420" height="38" rx="19" fill="#b9bbd6"/>{news}</g>))}
        <rect x="1" y="84" width={0.5 + 1057.5 * load} height="7" fill={ACCENT} opacity={if load > 0. { 1. - loaded } else { 0. }}/>
        {at(1140., 0., svgr!(<g>
            {card(480., 520., "#ffffff", HAIR)}
            <path d="M1 86V23Q1 1 23 1H457Q479 1 479 23V86Z" fill="#e4e5f2"/>
            {text("Ana's phone", 40., 56., 36, TEXT)}
            {list([bought, 0., 0.], GREEN)}
            <path d="M286 440H450" stroke={HAIR} stroke-width="6" stroke-linecap="round"/>
            {milk(hers, 313., 296.)}
            {touch}
        </g>))}
        <rect x="750" y="222" width="150" height="230" rx="18" fill="none" stroke={RED} stroke-width="6" opacity={clash}/>
        <rect x="1433" y="222" width="150" height="230" rx="18" fill="none" stroke={RED} stroke-width="6" opacity={clash}/>
        {pointer}
    </g>)
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let words = if t < FIRST[1] - 0.2 {
            caption(f, ctx, &[("Open another tab.", -1., TEXT)], FIRST[1] - 0.2)
        } else if t < FIRST[2] {
            caption(
                f,
                ctx,
                &[("Ana buys the milk.", FIRST[1] - 0.2, TEXT)],
                FIRST[2],
            )
        } else if t < CODE {
            caption(
                f,
                ctx,
                &[
                    ("The list is old.", FIRST[2], TEXT),
                    ("Too much milk.", FIRST[3] + 0.4, RED),
                ],
                CODE,
            )
        } else if t < SECOND[1] - 0.2 {
            caption(
                f,
                ctx,
                &[("Load it again on return.", CODE, TEXT)],
                SECOND[1] - 0.2,
            )
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Ana buys the milk.", SECOND[1] - 0.2, TEXT),
                    ("The list shows it.", FRESH, GREEN),
                ],
                END + 0.4,
            )
        };
        let open = go(f, CODE - 0.2);
        let old = 1. - show(f, CODE);
        let before = if old > 0. {
            stage(f, FIRST, None)
        } else {
            Svgr::empty()
        };
        let after = if t < CODE {
            Svgr::empty()
        } else {
            stage(f, SECOND, Some(FRESH))
        };
        let code = snippet(
            f,
            [
                "const list = computed(loadList, 'list')",
                "  .extend(withAsyncData(), withRefetchOn([(refetch) =>",
                "    onEvent(window, 'focus', () => refetch())]))",
            ],
            EXTEND,
            CALL,
            &[SECOND[2]],
        );
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{words}
            {fade(open, at(LEFT, 232. - 50. * (1. - open), code))}
            {at(LEFT, mix(340., 516., open), svgr!(<g>{after}{fade(old, before)}</g>))}
            {finish(f, END, "npx jsrepo add withRefetchOn")}</g>)
    }
}
