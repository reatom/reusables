//! One sheet becomes two only when the clipboard accepts the write.
use super::*;

const BLUE: &str = "#1448e7";
const NAVY: &str = "#061f73";
const YELLOW: &str = "#ffdc32";
const WHITE: &str = "#ffffff";

#[derive(Debug)]
enum CopyShot {
    Ask,
    Success,
    Refusal,
    Install,
}
pub(super) fn scenes() -> Scenes<'static> {
    Scenes::from(vec![
        &CopyShot::Ask as &dyn Scene,
        &CopyShot::Success,
        &CopyShot::Refusal,
        &CopyShot::Install,
    ])
}

// The shadow and the folded corner share the same projection as the sheet.
fn paper<'a>(y: f32, color: &'static str) -> Svgr<'a> {
    svgr!(<g transform={Transform::translate(1350., y)}>
        <path d="M-360 -24L-30 -204L360 10V32L30 212L-360 -2Z" fill={NAVY} stroke={NAVY} stroke-width="8" stroke-linejoin="round"/>
        <path d="M-360 -24L-30 -204L248 -51L248 71L30 190Z" fill={color} stroke={NAVY} stroke-width="8" stroke-linejoin="round"/>
        <path d="M248 -51L360 10L248 71Z" fill="#accbff" stroke={NAVY} stroke-width="8" stroke-linejoin="round"/>
        <path d="M-218 -27L-35 -127M-138 17L45 -83M-58 61L72 -10M22 105L112 56" fill="none" stroke={BLUE} stroke-width="20" stroke-linecap="round"/>
    </g>)
}

fn pointer<'a>(x: f32, y: f32) -> Svgr<'a> {
    svgr!(<g transform={Transform::translate(x,y)}>
        <path d="M0 0L21 130L51 99L83 153L112 136L80 83L126 73Z" fill={WHITE} stroke={NAVY} stroke-width="9" stroke-linejoin="round"/>
    </g>)
}

impl Scene for CopyShot {
    fn duration(&self) -> Duration<'_> {
        Duration::Seconds(4.)
    }
    fn name(&self) -> &'static str {
        match self {
            Self::Ask => "Question",
            Self::Success => "Copied",
            Self::Refusal => "Failed",
            Self::Install => "Install",
        }
    }
    fn render_frame<'a>(&'a self, mut f: Frame, ctx: &FFramesContext<'a, '_>) -> Svgr<'a> {
        let t = f.seconds();
        let base = svgr!(<g>
            <rect width="1920" height="1080" fill={BLUE}/>
            {code("Reatom Reusables",172,154,40,WHITE)}
            <path d="M172 203H1748" stroke="#88acff" stroke-width="3"/>
        </g>);
        match self {
            Self::Ask => {
                let lift = step(&f, 0.5) - step(&f, 3.5);
                let bob = 14. * (t * std::f32::consts::PI).sin();
                svgr!(<g>{base}
                    {title(&mut f,ctx,"Did it",165,489,760,190,WHITE)}
                    <g opacity={step(&f,0.)} transform={Transform::translate(0.,60.*(1.-step(&f,0.)))}>
                        {title(&mut f,ctx,"copy?",165,695,760,190,YELLOW)}
                    </g>
                    <g opacity={step(&f,1.5)}>{code("reatomClipboard()",174,868,62,WHITE)}</g>
                    {paper(592.+132.*lift+bob,YELLOW)}
                    {paper(578.-110.*lift+bob,WHITE)}
                </g>)
            }
            Self::Success | Self::Refusal => {
                // Click on beat 2, then display the result for the default 2000 ms.
                let success = matches!(self, Self::Success);
                let active = (1.0..3.0).contains(&t);
                let travel = step(&f, 0.25) - step(&f, 2.25);
                let press = step(&f, 0.5) - step(&f, 1.);
                let lift = step(&f, 1.) - step(&f, 2.52);
                let text = if !active {
                    "Copy"
                } else if success {
                    "Copied"
                } else {
                    "Failed"
                };
                let status = if !active {
                    "'idle'"
                } else if success {
                    "'copied'"
                } else {
                    "'failed'"
                };
                let title_text = if success {
                    "Copy text"
                } else {
                    "Write blocked"
                };
                let remain = 1. - ((t - 1.) / 2.).clamp(0., 1.);
                let icon = if !active {
                    svgr!(<path d="M-20 12H-38V-40H4V-24M-16 -19H28V36H-16Z" stroke={NAVY} fill="none" stroke-width="8" stroke-linejoin="round"/>)
                } else if success {
                    svgr!(<path d="M-36 0L-10 26L38 -28" stroke={NAVY} stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round"/>)
                } else {
                    svgr!(<path d="M-28 -28L28 28M28 -28L-28 28" stroke={NAVY} stroke-width="11" stroke-linecap="round"/>)
                };
                let response = if success {
                    svgr!(<g>{paper(592.+132.*lift,YELLOW)}{paper(578.-110.*lift,WHITE)}</g>)
                } else {
                    let recoil = lift * (t * std::f32::consts::TAU * 3.).sin() * 14.;
                    svgr!(<g transform={Transform::translate(recoil,0.)}>
                        {paper(592.,YELLOW)}{paper(578.,WHITE)}
                        <g transform={Transform::translate(1350.,565.-60.*lift)} opacity={lift}>
                            <circle r="124" fill={YELLOW} stroke={NAVY} stroke-width="10"/>
                            <path d="M-50 -50L50 50M-50 50L50 -50" stroke={NAVY} stroke-width="29" stroke-linecap="round"/>
                        </g>
                    </g>)
                };
                svgr!(<g>{base}
                    {title(&mut f,ctx,title_text,165,386,786,129,WHITE)}
                    {code("clipboard() ->",175,505,49,WHITE)}
                    {code(status,618,505,49,YELLOW)}
                    <rect x="174" y="630" width="590" height="180" rx="40" fill={NAVY}/>
                    <g transform={Transform::translate(174.,600.+26.*press)}>
                        <rect width="590" height="180" rx="40" fill={if active{YELLOW}else{WHITE}} stroke={NAVY} stroke-width="8"/>
                        <g transform="translate(113 90)">{icon}</g>
                        <text text-anchor="middle" x="350" y="121" fill={NAVY} font-family={FACE} font-weight="700" font-size="90">{text}</text>
                    </g>
                    <g opacity={if active{1.}else{0.}}>
                        <rect x="174" y="871" width="590" height="12" rx="6" fill={NAVY}/>
                        <rect x="174" y="871" width={590.*remain.max(0.001)} height="12" rx="6" fill={YELLOW}/>
                        {code("2 s",805,895,45,WHITE)}
                    </g>
                    {response}
                    {pointer(868.-163.*travel,787.-67.*travel+26.*press)}
                </g>)
            }
            Self::Install => {
                let intro = step(&f, 0.);
                let reach = step(&f, 1.25);
                let press = step(&f, 1.5) - step(&f, 2.);
                svgr!(<g>{base}
                    {title(&mut f,ctx,"reatomClipboard",165,490,1570,186,WHITE)}
                    <g transform={Transform::translate(0.,60.*(1.-intro))} opacity={intro}>
                        <rect x="172" y="639" width="1576" height="196" rx="38" fill={NAVY}/>
                        <g transform={Transform::translate(0.,22.*press)}>
                            <rect x="172" y="609" width="1576" height="196" rx="38" fill={YELLOW} stroke={NAVY} stroke-width="8"/>
                            {code("npx jsrepo add reatomClipboard",233,730,66,NAVY)}
                            <g transform="translate(1610 705)">
                                <path d="M-20 12H-38V-40H4V-24M-16 -19H28V36H-16Z" stroke={NAVY} fill="none" stroke-width="8" stroke-linejoin="round" opacity={1.-step(&f,2.)}/>
                                <path d="M-36 0L-10 26L38 -28" stroke={NAVY} stroke-width="11" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity={step(&f,2.)}/>
                            </g>
                        </g>
                    </g>
                    {pointer(1400.+242.*reach,836.-100.*reach+22.*press)}
                </g>)
            }
        }
    }
}
