use fframes::{
    AudioTimestamp::{Eof, Second},
    animation::{AnimationRuntime, Easing},
    *,
};
use std::sync::LazyLock;
include_media_dir!(pub struct ReusablesFilmMedia, "media");
pub const WIDTH: usize = 1920;
pub const HEIGHT: usize = 1080;
const INK: &str = "#171721";
const PAPER: &str = "#fdfdff";
const LILAC: &str = "#bca4e0";
const MINT: &str = "#77d6b3";
const MONO: &str = "JetBrains Mono";
const FACE: &str = "Space Grotesk";
static EASE: LazyLock<AnimationRuntime> =
    LazyLock::new(|| AnimationRuntime::new(0.48, &Easing::EaseInOut));
fn step(f: &Frame, at: f32) -> f32 {
    f.animate_runtime(AnimateRuntimeInput {
        on_second: at,
        from: 0.,
        to: 1.,
        animation_runtime: &EASE,
    })
}
impl Video for ReusablesFilmVideo {
    const WIDTH: usize = WIDTH;
    const HEIGHT: usize = HEIGHT;
    const FPS: usize = 30;
    fn duration(&self) -> Duration<'_> {
        Duration::Auto
    }
    fn audio(&self) -> AudioMap<'_> {
        let cue = match self.0 {
            Film::History => "score.wav",
            Film::Intro => "intro.wav",
            Film::Clipboard => "clipboard.wav",
            Film::Undo => "undo.wav",
            Film::Debounce => "debounce.wav",
            Film::Scroll => "scroll.wav",
            Film::Refetch => "refetch.wav",
            Film::Timer => "timer.wav",
            Film::Loading => "loading.wav",
            Film::Agent => "agent.wav",
            Film::Tweakpane => "tweakpane.wav",
            Film::Copy => "copy.wav",
            Film::Errors => "errors.wav",
            Film::Autosave => "autosave.wav",
            Film::Queue => "queue.wav",
            Film::Follow => "follow.wav",
            Film::Confirm => "confirm.wav",
            Film::Send => "send.wav",
            Film::Pressed => "pressed.wav",
        };
        let gain = match self.0 {
            Film::Intro => 0.9,
            Film::Undo => 0.5,
            Film::Debounce => 1.8,
            Film::Scroll => 0.9,
            Film::Refetch => 1.9,
            Film::Timer => 1.1,
            Film::Loading => 0.8,
            Film::Agent => 0.5,
            Film::Tweakpane => 0.8,
            Film::Copy => 1.2,
            Film::Errors => 0.8,
            Film::Autosave => 1.6,
            Film::Queue => -0.3,
            Film::Follow => 1.1,
            Film::Confirm => 1.,
            Film::Send => 0.4,
            Film::Pressed => 0.6,
            _ => 0.,
        };
        AudioMap::from([AudioTrack::new(cue, Second(0.)..Eof)
            .gain_db(gain)
            .fade_out(1.)])
    }
    fn define_scenes(&self) -> Scenes<'_> {
        match self.0 {
            Film::Clipboard => return clipboard::scenes(),
            Film::Intro => return Scenes::from(vec![&intro::Story as &dyn Scene]),
            Film::Undo => return Scenes::from(vec![&undo::Story as &dyn Scene]),
            Film::Debounce => return Scenes::from(vec![&debounce::Story as &dyn Scene]),
            Film::Scroll => return Scenes::from(vec![&scroll::Story as &dyn Scene]),
            Film::Refetch => return Scenes::from(vec![&refetch::Story as &dyn Scene]),
            Film::Timer => return Scenes::from(vec![&timer::Story as &dyn Scene]),
            Film::Loading => return Scenes::from(vec![&loading::Story as &dyn Scene]),
            Film::Agent => return Scenes::from(vec![&agent::Story as &dyn Scene]),
            Film::Tweakpane => return Scenes::from(vec![&tweakpane::Story as &dyn Scene]),
            Film::Copy => return Scenes::from(vec![&copy::Story as &dyn Scene]),
            Film::Errors => return Scenes::from(vec![&errors::Story as &dyn Scene]),
            Film::Autosave => return Scenes::from(vec![&autosave::Story as &dyn Scene]),
            Film::Queue => return Scenes::from(vec![&queue::Story as &dyn Scene]),
            Film::Follow => return Scenes::from(vec![&follow::Story as &dyn Scene]),
            Film::Confirm => return Scenes::from(vec![&confirm::Story as &dyn Scene]),
            Film::Send => return Scenes::from(vec![&send::Story as &dyn Scene]),
            Film::Pressed => return Scenes::from(vec![&pressed::Story as &dyn Scene]),
            Film::History => {}
        }
        Scenes::from(vec![
            &Shot::Question as &dyn Scene,
            &Shot::Install,
            &Shot::Edit,
            &Shot::History,
            &Shot::Brand,
        ])
    }
    fn render_frame<'a>(&'a self, frame: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        svgr!(<svg xmlns="http://www.w3.org/2000/svg" width="1920" height="1080">
 <rect width="1920" height="1080" fill={INK}/>{ctx.render_scenes(&frame)}</svg>)
    }
}
fn title<'a>(
    f: &mut Frame,
    ctx: &FFramesContext<'a, '_>,
    s: &'static str,
    x: i32,
    y: i32,
    max: usize,
    mut size: usize,
    color: &'static str,
) -> Svgr<'a> {
    while size > 40
        && f.text_width(
            ctx,
            FontQuery {
                family: FACE,
                weight: 700,
                size,
                ..Default::default()
            },
            s,
        )
        .unwrap_or(0)
            > max
    {
        size -= 2;
    }
    svgr!(<text x={x} y={y} font-family={FACE} font-weight="700" font-size={size} fill={color}>{s}</text>)
}
fn code<'a>(s: impl Into<String>, x: i32, y: i32, size: i32, color: &'static str) -> Svgr<'a> {
    let text: String = s.into();
    svgr!(<text x={x} y={y} font-family={MONO} font-weight="500" font-size={size} fill={color}>{text}</text>)
}
// The same readings drive the indicator, dial and history buffer.
const READINGS: [i32; 4] = [18, 21, 24, 22];
fn thermometer<'a>(f: &Frame, history: bool) -> Svgr<'a> {
    let mut angle = -96.;
    let mut index = 0;
    let mut shift = 1.;
    for i in 1..4 {
        let at = if history {
            [0., 0.25, 0.75, 1.75][i]
        } else {
            i as f32 - 0.25
        };
        let p = step(f, at);
        angle += 24. * (READINGS[i] - READINGS[i - 1]) as f32 * p;
        if f.seconds() >= at + 0.23 {
            index = i;
            shift = step(f, at + 0.23);
        }
    }
    let ticks:Vec<_>=(0..=90).map(|i|{
 let a=i as f32*3.-135.;
 let color=if a<=angle {MINT}else{"#49495f"};
 let len=if i%5==0{60}else{36};
 svgr!(<g transform={format!("rotate({a})")}><rect x="-4" y="-325" width="8" height={len} rx="4" fill={color}/></g>)
 }).collect();
    let cards: Vec<_> =
        if history {
            (0..=index).map(|i|{
 let age=index-i;
 let x=185.+(age as f32-if age>0{1.-shift}else{0.})*202.;
 let y=595.+if age==0{60.*(1.-shift)}else{0.};
 let color=if age==0{MINT}else{"#35354c"};
 let text=if age==0{INK}else{PAPER};
 svgr!(<g transform={Transform::translate(x,y)} opacity={if age==0{shift}else{1.}}>
 <rect width="178" height="150" rx="26" fill={color}/>
 {code(READINGS[i].to_string(),42,103,78,text)}</g>)
 }).collect()
        } else {
            vec![]
        };
    svgr!(<g>{cards}
 <g transform="translate(1390 540)">
 <circle r="372" fill="#222234" stroke="#35354c" stroke-width="3"/>
 {ticks}
 <g transform={format!("rotate({angle})")}><circle cy="-240" r="13" fill={MINT}/></g>
 <text text-anchor="middle" y="58" font-family={FACE} font-weight="700" font-size="192" fill={PAPER}>{format!("{}°",READINGS[index])}</text>
 <text text-anchor="middle" y="145" font-family={MONO} font-weight="500" font-size="33" fill={LILAC}>"CELSIUS"</text>
 <path d="M-94 276h40 M54 276h40 M74 256v40" stroke={PAPER} stroke-width="7" stroke-linecap="round"/>
 </g></g>)
}
/// The logo, with the same circles as public/favicon.svg of the site.
fn mark<'a>(f: &Frame, start: f32) -> Svgr<'a> {
    let nodes: Vec<_> = [
        (180, 180, 130),
        (215, 180, 70),
        (150, 94, 38),
        (100, 195, 40),
        (165, 275, 30),
        (250, 265, 20),
        (57, 270, 20),
        (215, 345, 36),
        (310, 290, 36),
        (345, 195, 30),
        (321, 107, 25),
        (260, 50, 20),
        (120, 330, 25),
    ]
    .into_iter()
    .enumerate()
    .map(|(i, (x, y, r))| {
        let p = step(f, start + i as f32 * 0.045);
        svgr!(<circle cx={x} cy={y} r={r as f32*(0.1+0.9*p)} opacity={p}/>)
    })
    .collect();
    // The white disc keeps the dark body visible on a dark background.
    let disc = step(f, start - 0.1);
    svgr!(<g fill="#151134" stroke="#fff" stroke-width="15">
 <circle cx="200" cy="200" r={200. * (0.6 + 0.4 * disc)} fill="#fff" stroke="none" opacity={disc}/>
 <circle cx="200" cy="200" r={175. * (0.6 + 0.4 * disc)} stroke="none" opacity={disc}/>{nodes}</g>)
}
#[derive(Debug)]
enum Shot {
    Question,
    Install,
    Edit,
    History,
    Brand,
}
impl Scene for Shot {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(4.)
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let wipe = step(&f, 3.5);
        match self {
            Self::Question => svgr!(<g>
 {code("Reatom Reusables",185,260,40,LILAC)}
 {title(&mut f,ctx,"What was",180,485,815,152,PAPER)}
 <g transform={Transform::translate(0.,35.*(1.-step(&f,0.12)))} opacity={step(&f,0.12)}>
 {title(&mut f,ctx,"the last",180,635,800,152,PAPER)}
 {title(&mut f,ctx,"value?",180,785,800,152,MINT)}</g>
 {thermometer(&f,false)}
 <circle cx="1390" cy="540" r={1.+1550.*wipe} fill={PAPER} opacity={wipe}/></g>),
            Self::Install => {
                let cmd = "npx jsrepo add withHistory";
                let n = ((t - 0.4) * 23.).clamp(0., cmd.len() as f32) as usize;
                let open = step(&f, 1.8);
                svgr!(<g><rect width="1920" height="1080" fill={PAPER}/>
 {title(&mut f,ctx,"Copy the source.",180,345,1550,155,INK)}
 <rect x="180" y="435" width="1560" height={192.+150.*open} rx="32" fill={INK}/>
 {code(">",235,555,64,MINT)}{code(&cmd[..n],310,555,68,PAPER)}
 <rect x={314.+n as f32*40.8} y="491" width="7" height="79" fill={MINT} opacity={1.-open}/>
 <g opacity={open} transform={Transform::translate(0.,-50.*(1.-open))}>
 <path d="M238 687l15 15 32 -37" stroke={MINT} fill="none" stroke-width="8"/>
 {code("src/reatom",310,703,56,LILAC)}</g>
 <rect x={180.*(1.-wipe)} y={435.*(1.-wipe)} width={1560.+360.*wipe} height={342.+738.*wipe} rx="32" fill={INK} opacity={wipe}/>
 </g>)
            }
            Self::Edit => {
                let p = step(&f, 1.75);
                svgr!(<g>
 {title(&mut f,ctx,"Set the history limit.",180,307,1570,142,PAPER)}
 <g opacity={step(&f,0.)} transform={Transform::translate(80.*(1.-step(&f,0.)),0.)}>
 {code("const temp = atom(18)",186,515,74,PAPER)}
 {code(".extend(withHistory(",275,638,74,LILAC)}
 <rect x="1159" y="555" width="54" height="108" rx="9" fill={MINT}/>
 <g opacity={1.-p} transform={Transform::translate(0.,-54.*p)}>{code("2",1164,638,74,INK)}</g>
 <g opacity={p} transform={Transform::translate(0.,54.*(1.-p))}>{code("3",1164,638,74,INK)}</g>
 {code("))",1215,638,74,LILAC)}</g>
 <g opacity={p}><path d="M1186 687v92H987" stroke={MINT} stroke-width="4" fill="none"/>
 {code("Keep 3 previous values",185,793,56,MINT)}</g>
 </g>)
            }
            Self::History => svgr!(<g>
 {code("temp.history()",185,298,55,LILAC)}
 {title(&mut f,ctx,"Current + past",180,477,795,121,PAPER)}
 {thermometer(&f,true)}
 <circle cx="960" cy="290" r={1.+1280.*wipe} opacity={wipe} fill={PAPER}/></g>),
            Self::Brand => svgr!(<g><rect width="1920" height="1080" fill={PAPER}/>
 <g transform="translate(760 90)">{mark(&f, 0.)}</g>
 <text x="960" y="657" text-anchor="middle" font-family={FACE} font-weight="700" font-size="164" fill={INK}>"Reatom Reusables"</text>
 <g opacity={step(&f,0.5)}>
 {code("reusables.reatom.dev",600,830,60,"#51498b")}
 <rect x="600" y="862" height="9" width={1.+719.*step(&f,1.48)} fill={MINT}/></g></g>),
        }
    }
}
mod agent;
mod autosave;
mod confirm;
mod copy;
mod cues;
mod debounce;
mod errors;
mod follow;
mod intro;
mod loading;
mod pressed;
mod queue;
mod refetch;
mod scroll;
mod send;
mod timer;
mod tweakpane;
mod ui;
mod undo;
use cli::clap;
#[derive(Debug, Clone, Copy, clap::ValueEnum)]
pub enum Film {
    Intro,
    History,
    Undo,
    Debounce,
    Scroll,
    Refetch,
    Timer,
    Loading,
    Agent,
    Tweakpane,
    Copy,
    Errors,
    Autosave,
    Queue,
    Follow,
    Confirm,
    Send,
    Pressed,
    Clipboard,
}
#[derive(Debug)]
pub struct ReusablesFilmVideo(pub Film);
mod clipboard;
