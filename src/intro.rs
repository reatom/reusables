//! A trip planner has three faults. Three copied files fix them.
use super::*;
use cues::intro::*;
use ui::*;

const WORD: &str = "trastevere";
const TASKS: [&str; 4] = [
    "Book flights",
    "Renew passport",
    "Reserve hotel",
    "Buy train tickets",
];
const NAMES: [&str; 3] = ["withUndo", "withDebounce", "withFormUnsavedWarning"];
const FILE_NAMES: [&str; 3] = [
    "with-undo.ts",
    "with-debounce.ts",
    "with-form-unsaved-warning.ts",
];
// Purposes and names as in the catalog.
const CATALOG_ROWS: [(&str, &str); 9] = [
    ("Undo and redo", "withUndo"),
    ("Save when typing stops", "withDebounce"),
    ("Ask before closing the tab", "withFormUnsavedWarning"),
    ("Submit a form by itself", "withFormAutoSubmit"),
    ("Focus the first invalid field", "withFormAutoFocusOnError"),
    ("Load again on tab focus", "withRefetchOn"),
    ("Show “copied” or “failed”", "reatomClipboard"),
    ("Light, dark or system theme", "reatomThemePreference"),
    ("Countdown with pause", "reatomTimer"),
];

#[derive(Debug)]
pub struct Story;

#[derive(Clone, Copy, PartialEq)]
enum Side {
    Search,
    Message,
}

struct App {
    /// Height of the second task: 1 is there, 0 is deleted.
    row: f32,
    glow: f32,
    side: Side,
    enter: f32,
    letters: usize,
    requests: usize,
    /// The part of the delay that is over.
    wait: f32,
    fixed: bool,
    results: f32,
    tab_hot: f32,
}

fn chrome<'a>(hot: f32) -> Svgr<'a> {
    svgr!(<g>
        {card(1620., 760., "#ffffff", HAIR)}
        <path d="M1 72V22A21 21 0 0 1 22 1H1598A21 21 0 0 1 1619 22V72Z" fill="#e4e5f2"/>
        <path d="M26 72V34A18 18 0 0 1 44 16H330A18 18 0 0 1 348 34V72Z" fill="#ffffff"/>
        <circle cx="314" cy="45" r="21" fill="#c92a45" opacity={hot}/>
        {text("Rome trip", 52., 56., 30, TEXT)}
        {cross(314., 45., 9., if hot > 0.5 { "#ffffff" } else { SOFT })}
    </g>)
}

fn app<'a>(s: &App) -> Svgr<'a> {
    let mut y = 104.;
    let rows: Vec<_> = TASKS
        .iter()
        .enumerate()
        .map(|(i, name)| {
            let p = if i == 1 { s.row } else { 1. };
            let here = y;
            y += 116. * p.clamp(0., 1.);
            let glow = if i == 1 { s.glow } else { 0. };
            fade(p, at(56. + 90. * (1. - p), here, svgr!(<g>
                <rect width="744" height="98" rx="16" fill="#ffffff" stroke={HAIR} stroke-width="2"/>
                <rect width="744" height="98" rx="16" fill="#c9f2e1" stroke={GREEN} stroke-width="4" opacity={glow}/>
                <rect x="28" y="29" width="40" height="40" rx="10" fill="none" stroke="#8e8fb0" stroke-width="3"/>
                {text(*name, 96., 63., 38, TEXT)}
                {cross(698., 49., 11., SOFT)}
            </g>)))
        })
        .collect();
    let side = match s.side {
        Side::Search => {
            let count = match s.requests {
                0 => String::new(),
                1 => "1 request".into(),
                n => format!("{n} requests"),
            };
            let color = if s.fixed { GREEN } else { RED };
            let from = s.requests.saturating_sub(5);
            let log: Vec<_> = (from..s.requests)
                .map(|i| {
                    let q = if s.fixed { WORD } else { &WORD[..i + 1] };
                    mono(
                        format!("GET /hotels?q={q}"),
                        0.,
                        246. + 52. * (i - from) as f32,
                        32,
                        color,
                    )
                })
                .collect();
            let results: Vec<_> = ["Casa Trastevere", "Hotel Trastevere"]
                .iter()
                .enumerate()
                .map(|(i, name)| {
                    svgr!(<g transform={Transform::translate(0., 280. + 92. * i as f32)}>
                    <rect width="704" height="78" rx="14" fill="#f1f2fa"/>
                    {text(*name, 28., 51., 34, TEXT)}
                </g>)
                })
                .collect();
            svgr!(<g>
                {text("Hotel search", 0., 34., 32, SOFT)}
                <text x="704" y="36" text-anchor="end" font-family="Inter" font-weight="700" font-size="40" fill={color}>{count}</text>
                <rect y="62" width="704" height="100" rx="16" fill="#ffffff" stroke={ACCENT} stroke-width="3"/>
                {text(&WORD[..s.letters], 28., 126., 42, TEXT)}
                <rect y="176" width={0.5 + 703.5 * s.wait} height="10" rx="5" fill={ACCENT} opacity={if s.wait > 0. && s.wait < 1. { 1. } else { 0. }}/>
                {log}{fade(s.results, svgr!(<g>{results}</g>))}
            </g>)
        }
        Side::Message => svgr!(<g>
            {text("Message to the hotel", 0., 34., 32, SOFT)}
            <rect y="62" width="704" height="206" rx="16" fill="#ffffff" stroke={ACCENT} stroke-width="3"/>
            {text("We land at 23:40.", 28., 128., 42, TEXT)}
            {text("Please keep our room.", 28., 192., 42, TEXT)}
            <rect y="300" width="170" height="84" rx="16" fill={ACCENT}/>
            {text("Send", 45., 354., 36, "#ffffff")}
            {text("Not sent yet", 204., 354., 34, SOFT)}
        </g>),
    };
    svgr!(<g>{chrome(s.tab_hot)}{rows}
        {fade(s.enter, at(860. + 60. * (1. - s.enter), 104., side))}</g>)
}

fn leave_dialog<'a>(p: f32, stay: f32) -> Svgr<'a> {
    fade(
        p,
        svgr!(<g>
        <rect y="72" width="1620" height="688" fill="#171721" opacity="0.34"/>
        <g transform={Transform::translate(440., 96. - 90. * (1. - p))}>
            {card(740., 330., "#ffffff", HAIR)}
            {bold("Leave site?", 44., 84., 46, TEXT)}
            {text("Changes you made may not be saved.", 44., 150., 34, SOFT)}
            <rect x="308" y="212" width="184" height="80" rx="40" fill="#ffffff" stroke={HAIR} stroke-width="3"/>
            {text("Leave", 353., 264., 34, ACCENT)}
            <rect x="512" y="212" width="184" height="80" rx="40" fill={ACCENT}/>
            <rect x="512" y="212" width="184" height="80" rx="40" fill="#151134" opacity={0.5 * stay}/>
            {text("Cancel", 546., 264., 34, "#ffffff")}
        </g>
    </g>),
    )
}

fn undo_keys<'a>(f: &Frame, show_at: f32, leave: f32, hits: &[f32]) -> Svgr<'a> {
    let p = show(f, show_at) * (1. - show(f, leave));
    let down: f32 = hits.iter().map(|h| press(f, *h)).sum();
    fade(
        p,
        svgr!(<g>{key("⌘", 1040., 350., 130., down)}{key("Z", 1190., 350., 130., down)}</g>),
    )
}

impl Story {
    fn trouble<'a>(&self, f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let side = if t < MESSAGE {
            Side::Search
        } else {
            Side::Message
        };
        let letters = typed(f, TYPING, 0.125, WORD.len());
        let closed = show(f, CLOSE + 0.1);
        let s = App {
            row: 1. - go(f, DELETE),
            glow: 0.,
            side,
            enter: if side == Side::Search {
                go(f, SEARCH - 0.3) * (1. - show(f, MESSAGE - 0.3))
            } else {
                show(f, MESSAGE)
            },
            letters,
            requests: letters,
            wait: 0.,
            fixed: false,
            results: 0.,
            tab_hot: show(f, CLOSE - 0.35),
        };
        let words = if t < SEARCH - 0.05 {
            caption(
                f,
                ctx,
                &[
                    ("Wrong task deleted.", -1., TEXT),
                    ("⌘Z does nothing.", 1.6, RED),
                ],
                SEARCH - 0.05,
            )
        } else if t < MESSAGE {
            caption(
                f,
                ctx,
                &[
                    ("Every letter", SEARCH, TEXT),
                    ("sends a request.", TYPING, RED),
                ],
                MESSAGE,
            )
        } else {
            caption(
                f,
                ctx,
                &[
                    ("Tab closed by accident.", MESSAGE, TEXT),
                    ("Text lost.", CLOSE + 0.2, RED),
                ],
                COMMAND,
            )
        };
        let pointer = cursor(
            f,
            &[
                (0., 1180., 800.),
                (0.3, 905., 530.),
                (SEARCH - 0.1, 1610., 500.),
                (CLOSE - 0.85, 466., 312.),
            ],
            &[DELETE, CLOSE],
        );
        svgr!(<g>{words}
            {fade(1. - closed, zoom(960., 600., 1. - 0.12 * closed, svgr!(<g>
                {at(LEFT, 262., app(&s))}
                {at(LEFT, 262., undo_keys(f, 1.45, SEARCH - 0.4, &[1.75, 2.25, 2.75]))}
            </g>)))}
            {fade(1. - show(f, CLOSE + 0.5), pointer)}</g>)
    }

    fn install<'a>(&self, f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let words = caption(
            f,
            ctx,
            &[("Copy three files into your project.", COMMAND, TEXT)],
            FIX_UNDO,
        );
        let gone = go(f, FIX_UNDO - 0.45);
        let start = "npx jsrepo add";
        let n = typed(f, COMMAND + 0.25, 0.04, start.len());
        let mut x = 48. + 15. * 25.2;
        let names: Vec<_> = NAMES
            .iter()
            .zip(FILES)
            .map(|(name, when)| {
                let p = spring(f, when - 0.2);
                let here = x;
                x += (name.len() + 1) as f32 * 25.2;
                fade(
                    show(f, when - 0.2),
                    mono(*name, here, 84. - 30. * (1. - p), 42, MINT),
                )
            })
            .collect();
        let code = [
            [
                "  (target) => {",
                "    const history =",
                "      atom(empty)",
                "    …",
                "    return {",
                "      undo,",
                "      redo,",
            ],
            [
                "  (target) => {",
                "    const schedule =",
                "      action(…)",
                "    …",
                "    return {",
                "      schedule,",
                "      flush,",
            ],
            [
                "  (target) => {",
                "    onEvent(",
                "      window,",
                "      'beforeunload',",
                "      …",
                "    )",
                "  }",
            ],
        ];
        let files: Vec<_> = FILE_NAMES
            .iter()
            .zip(FILES)
            .zip(code)
            .enumerate()
            .map(|(i, ((name, when), code))| {
                let p = spring(f, when);
                let lines: Vec<_> = code
                    .iter()
                    .enumerate()
                    .map(|(k, l)| ts(l, 14., 128. + 46. * k as f32, 30))
                    .collect();
                fade(
                    show(f, when),
                    at(
                        LEFT + 550. * i as f32,
                        520. - 130. * (1. - p),
                        svgr!(<g>
                    {card(520., 440., NIGHT, NIGHT)}
                    <path d="M0 72V22A22 22 0 0 1 22 0H498A22 22 0 0 1 520 22V72Z" fill="#35354c"/>
                    {mono(*name, 26., 47., if i == 2 { 27 } else { 32 }, PAPER)}{lines}
                </g>),
                    ),
                )
            })
            .collect();
        svgr!(<g>{words}
            <g opacity={1. - gone} transform={Transform::translate(0., -60. * gone)}>
                <g opacity={show(f, COMMAND)} transform={Transform::translate(LEFT, 262.)}>
                    <rect width="1620" height="136" rx="22" fill={NIGHT}/>
                    {mono(&start[..n], 48., 84., 42, PAPER)}{names}
                </g>
                {fade(show(f, FILES[0]), mono("src/reatom/", LEFT, 480., 36, SOFT))}
                {files}
            </g></g>)
    }

    fn repair<'a>(&self, f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let rise = go(f, FIX_UNDO - 0.25);
        let drop = go(f, SOURCE - 0.4);
        let letters = typed(f, TYPING_2, 0.125, WORD.len());
        let last = TYPING_2 + 9. * 0.125;
        let side = if t < FIX_CLOSE {
            Side::Search
        } else {
            Side::Message
        };
        let s = App {
            row: 1. - go(f, DELETE_2) * (1. - spring(f, UNDO)),
            glow: show(f, UNDO) * (1. - show(f, UNDO + 1.)),
            side,
            enter: if side == Side::Search {
                go(f, FIX_SEARCH - 0.2) * (1. - show(f, FIX_CLOSE - 0.3))
            } else {
                show(f, FIX_CLOSE)
            },
            letters,
            requests: (t >= REQUEST) as usize,
            wait: if letters == WORD.len() {
                ((t - last) / (REQUEST - last)).clamp(0., 1.)
            } else {
                0.
            },
            fixed: true,
            results: show(f, REQUEST + 0.3),
            tab_hot: show(f, CLOSE_2 - 0.35) * (1. - show(f, CLOSE_2 + 0.2)),
        };
        let (words, code) = if t < FIX_SEARCH - 0.05 {
            (
                caption(
                    f,
                    ctx,
                    &[
                        ("Deleted again.", FIX_UNDO + 0.3, TEXT),
                        ("⌘Z brings it back.", UNDO, GREEN),
                    ],
                    FIX_SEARCH - 0.05,
                ),
                snippet(
                    f,
                    [
                        "const tasks = atom(list, 'tasks')",
                        "  .extend(withUndo())",
                        "tasks.undo()",
                    ],
                    FIX_UNDO + 0.2,
                    FIX_UNDO + 0.7,
                    &[UNDO],
                ),
            )
        } else if t < FIX_CLOSE - 0.05 {
            (
                caption(
                    f,
                    ctx,
                    &[
                        ("Ten letters,", TYPING_2, TEXT),
                        ("one request.", REQUEST, GREEN),
                    ],
                    FIX_CLOSE - 0.05,
                ),
                snippet(
                    f,
                    [
                        "const search = action(findHotels, 'search')",
                        "  .extend(withAsync(), withDebounce(300))",
                        "search.schedule(text)",
                    ],
                    FIX_SEARCH,
                    FIX_SEARCH + 0.4,
                    &[REQUEST],
                ),
            )
        } else {
            (
                caption(
                    f,
                    ctx,
                    &[
                        ("Closed again.", FIX_CLOSE, TEXT),
                        ("The browser asks first.", CLOSE_2 + 0.1, GREEN),
                    ],
                    SOURCE - 0.2,
                ),
                snippet(
                    f,
                    [
                        "const message = reatomForm({ text: '' }, { onSubmit })",
                        "  .extend(withFormUnsavedWarning())",
                        "message.waitUnsavedWarning()",
                    ],
                    FIX_CLOSE,
                    FIX_CLOSE + 0.4,
                    &[CLOSE_2],
                ),
            )
        };
        let y = 510.;
        let dialog = show(f, CLOSE_2 + 0.1) * (1. - show(f, STAY + 0.1));
        let pointer = cursor(
            f,
            &[
                (0., 1180., 1000.),
                (DELETE_2 - 0.6, 905., y + 270.),
                (FIX_SEARCH, 1610., y + 232.),
                (CLOSE_2 - 0.6, 466., y + 50.),
                (STAY - 0.7, 1195., y + 350.),
            ],
            &[DELETE_2, CLOSE_2, STAY],
        );
        svgr!(<g opacity={1. - drop} transform={Transform::translate(0., 620. * (1. - rise) + 80. * drop)}>
            {words}{at(LEFT, 232., code)}
            {at(LEFT + 250., -64., undo_keys(f, DELETE_2 + 0.3, FIX_SEARCH - 0.3, &[UNDO]))}
            {at(LEFT, y, svgr!(<g>{app(&s)}
                {leave_dialog(dialog, press(f, STAY))}</g>))}
            {pointer}</g>)
    }

    fn source<'a>(&self, f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let words = caption(
            f,
            ctx,
            &[
                ("The files are yours.", SOURCE, TEXT),
                ("Edit them.", EDIT - 0.4, ACCENT),
            ],
            CATALOG,
        );
        let p = spring(f, SOURCE - 0.1);
        let gone = go(f, CATALOG - 0.4);
        let e = show(f, EDIT);
        let number = if e < 0.5 { "100" } else { "500" };
        let first = format!(
            "  <Target extends Atom>({{ limit = {number}, groupMs = 0 }}: UndoOptions = {{}}): Ext<"
        );
        let column = first.find(number).unwrap_or(0) as f32;
        let lines = [
            "export const withUndo =",
            &first,
            "    Target,",
            "    UndoExt<AtomState<Target>>",
            "  > =>",
            "  (target) => {",
            "    type State = AtomState<Target>",
            "",
            "    const { name } = target",
        ];
        let code: Vec<_> = lines
            .iter()
            .enumerate()
            .map(|(i, l)| ts(l, 48., 150. + 66. * i as f32, 32))
            .collect();
        fade(
            1. - gone,
            svgr!(<g>{words}
            <g transform={Transform::translate(LEFT, 262. + 700. * (1. - p) - 60. * gone)}>
                {card(1620., 740., NIGHT, NIGHT)}
                <path d="M0 78V22A22 22 0 0 1 22 0H1598A22 22 0 0 1 1620 22V78Z" fill="#35354c"/>
                {mono("src/reatom/with-undo.ts", 48., 51., 34, PAPER)}
                <rect x="24" y="172" width="1572" height="62" rx="10" fill="#6563a3" opacity={0.42 * show(f, EDIT - 0.5)}/>
                <rect x={48. + column * 19.2 - 5.} y="180" width="64" height="50" rx="8" fill="none" stroke={GOLD} stroke-width="4" opacity={show(f, EDIT - 0.2)}/>
                {code}</g></g>),
        )
    }

    fn catalog<'a>(&self, f: &mut Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let words = caption(
            f,
            ctx,
            &[("What else can you copy?", CATALOG, TEXT)],
            END + 0.4,
        );
        let scroll = 190. * go(f, CATALOG + 1.1);
        let rows: Vec<_> = CATALOG_ROWS
            .iter()
            .enumerate()
            .map(|(i, (purpose, name))| {
                let p = show(f, CATALOG + 0.06 * i as f32);
                fade(
                    p,
                    at(
                        LEFT,
                        262. + 95. * i as f32 - scroll + 40. * (1. - p),
                        svgr!(<g>
                    {text(*purpose, 0., 58., 44, TEXT)}
                    {mono(*name, 900., 57., 40, ACCENT)}
                    <rect y="92" width="1620" height="2" fill={HAIR}/>
                </g>),
                    ),
                )
            })
            .collect();
        svgr!(<g>
            <defs><clipPath id="rows"><rect y="240" width="1920" height="840"/></clipPath></defs>
            <g clip-path="url(#rows)">{rows}</g>{words}</g>)
    }
}

impl Scene for Story {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(LENGTH)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let f = &mut f;
        let mut layers = vec![];
        if t < COMMAND {
            layers.push(self.trouble(f, ctx));
        }
        if (COMMAND..FIX_UNDO + 0.1).contains(&t) {
            layers.push(self.install(f, ctx));
        }
        if (FIX_UNDO - 0.25..SOURCE + 0.1).contains(&t) {
            layers.push(self.repair(f, ctx));
        }
        if (SOURCE - 0.1..CATALOG + 0.1).contains(&t) {
            layers.push(self.source(f, ctx));
        }
        if t >= CATALOG {
            layers.push(self.catalog(f, ctx));
        }
        svgr!(<g><rect width="1920" height="1080" fill={BG}/>{layers}{finish(f, END, "npx jsrepo add withUndo")}</g>)
    }
}
