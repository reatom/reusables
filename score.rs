// Original 120 bpm cue. Rebuild with rustc --edition 2024 -O score.rs -o target/score && target/score
use std::{
    f32::consts::{PI, TAU},
    fs::File,
    io::{BufWriter, Write},
};
#[path = "src/cues.rs"]
mod cues;
const RATE: u32 = 48000;
fn main() -> std::io::Result<()> {
    for (cue, bars, transpose) in [("score", 10, 0), ("clipboard", 8, 2)] {
        compose(cue, bars, transpose)?;
    }
    use cues::*;
    story(
        "intro",
        intro::LENGTH,
        intro::COMMAND,
        intro::FIX_UNDO,
        intro::END,
        0,
    )?;
    story("undo", undo::LENGTH, undo::CODE, undo::UNDO, undo::END, 3)?;
    story(
        "debounce",
        debounce::LENGTH,
        debounce::CODE,
        debounce::TYPING_2,
        debounce::END,
        -2,
    )?;
    for (film, length, code, fix, end, transpose) in [
        ("scroll", scroll::LENGTH, scroll::CODE, scroll::PAY_2, scroll::END, 1),
        ("refetch", refetch::LENGTH, refetch::CODE, refetch::FRESH, refetch::END, -4),
        ("timer", timer::LENGTH, timer::CODE, timer::SECOND[2], timer::END, 5),
        ("loading", loading::LENGTH, loading::CODE, loading::SECOND[0], loading::END, 2),
        ("agent", agent::LENGTH, agent::CODE, agent::SEND, agent::END, -1),
        ("tweakpane", tweakpane::LENGTH, tweakpane::CODE, tweakpane::LOOPS[0], tweakpane::END, 4),
        ("copy", copy::LENGTH, copy::CODE, copy::SECOND[0], copy::END, 0),
        ("errors", errors::LENGTH, errors::CODE, errors::BOOK_2, errors::END, 3),
        ("autosave", autosave::LENGTH, autosave::CODE, autosave::SECOND[0], autosave::END, -3),
        ("queue", queue::LENGTH, queue::CODE, queue::SECOND[0], queue::END, -2),
        ("send", send::LENGTH, send::CODE, send::SEND_2, send::END, 4),
        ("confirm", confirm::LENGTH, confirm::CODE, confirm::PAW_2, confirm::END, -1),
        ("follow", follow::LENGTH, follow::CODE, follow::DRAG_2, follow::END, 1),
        ("pressed", pressed::LENGTH, pressed::CODE, pressed::SECOND, pressed::END, 2),
    ] {
        story(film, length, code, fix, end, transpose)?;
    }
    Ok(())
}
fn compose(cue: &str, bars: usize, transpose: i32) -> std::io::Result<()> {
    let mut samples = vec![0f32; 2 * bars * RATE as usize];
    let mut note = |start: f32, key: i32, gain: f32, decay: f32, kind: u8| {
        let hz = 440. * 2f32.powf((key + transpose - 69) as f32 / 12.);
        let mut seed = 1234567u32;
        let mut last = 0.;
        for (i, s) in samples
            .iter_mut()
            .skip((start * RATE as f32) as usize)
            .take((RATE as f32 * decay * 8.) as usize)
            .enumerate()
        {
            let t = i as f32 / RATE as f32;
            let p = TAU * hz * t;
            let v = match kind {
                1 => (TAU * 52. * t - 5. * (-45. * t).exp()).sin(),
                2 => {
                    seed = seed.wrapping_mul(1664525).wrapping_add(1013904223);
                    let noise = seed as f32 / u32::MAX as f32 - 0.5;
                    let hi = noise - last;
                    last = noise;
                    hi
                }
                3 => (p + 0.6 * (p * 2.).sin()).sin(),
                4 => p.sin() + 0.25 * (p * 2.01).sin() + 0.18 * (p * 0.999).sin(),
                5 => (p + 2.4 * (-25. * t).exp() * (p * 3.5).sin()).sin(),
                _ => (p + 1.6 * (-13. * t).exp() * (p * 3.).sin()).sin() + 0.22 * (p * 2.004).sin(),
            };
            *s +=
                gain * v * (t * if kind == 2 { 3000. } else { 300. }).min(1.) * (-t / decay).exp();
        }
    };
    for (bar, (bass, chord)) in [
        (38, [57, 61, 64, 66]),
        (33, [56, 59, 61, 64]),
        (35, [54, 57, 61, 64]),
        (31, [54, 57, 59, 62]),
        (38, [57, 61, 64, 66]),
        (33, [56, 59, 61, 64]),
        (35, [54, 57, 61, 64]),
        (31, [54, 57, 59, 62]),
        (38, [57, 61, 64, 66]),
        (38, [57, 62, 64, 69]),
    ]
    .into_iter()
    .enumerate()
    {
        let at = bar as f32 * 2.;
        let (bass, chord) = if bar == bars - 1 {
            (38, [57, 62, 64, 69])
        } else {
            (bass, chord)
        };
        let instrument = match cue {
            "intro" | "debounce" => 4,
            "undo" | "clipboard" => 5,
            _ => 0,
        };
        note(at, bass, 0.28, if cue == "intro" { 0.95 } else { 0.55 }, 3);
        for (i, key) in chord.into_iter().enumerate() {
            note(
                at + i as f32 * 0.024,
                key,
                0.085,
                if cue == "undo" { 0.34 } else { 0.82 },
                instrument,
            );
        }
        if bar == bars - 1 {
            note(at, 78, 0.15, 0.55, instrument);
            break;
        }
        if cue == "debounce" && bar == 2 {
            for i in 0..6 {
                note(4.75 + i as f32 * 0.25, 79, 0.18, 0.044, 5);
            }
            note(7., 86, 0.21, 0.35, 4);
        }
        let rhythm = match cue {
            "intro" => [(0., 0), (0.5, 1), (1., 2), (1.5, 3)],
            "undo" if (2..4).contains(&bar) => [(0., 3), (0.5, 2), (0.875, 1), (1.5, 0)],
            "undo" => [(0., 0), (0.5, 1), (0.875, 2), (1.5, 3)],
            "clipboard" => [(0., 2), (0.25, 3), (1., 1), (1.25, 0)],
            "debounce" => [(0., 0), (0.25, 0), (1.25, 2), (1.75, 1)],
            _ => [(0., 0), (0.75, 2), (1., 3), (1.5, 1)],
        };
        for (beat, index) in rhythm {
            if cue == "debounce" && (2..4).contains(&bar) {
                continue;
            }
            let k = chord[if bar % 2 == 0 || cue == "undo" {
                index
            } else {
                3 - index
            }] + 12;
            note(
                at + beat,
                k,
                0.14,
                if cue == "intro" { 0.36 } else { 0.19 },
                instrument,
            );
            note(at + beat + 0.375, k, 0.041, 0.15, instrument);
        }
        note(at + 1.25, bass + 12, 0.18, 0.23, 3);
        for beat in [0., 1., 1.75] {
            note(at + beat, 0, 0.32, 0.09, 1);
        }
        for i in 0..8 {
            if cue == "intro" && i % 4 != 2 || cue == "undo" && i % 2 == 1 {
                continue;
            }
            note(
                at + i as f32 * 0.25,
                0,
                if i % 4 == 2 { 0.22 } else { 0.07 },
                if i % 4 == 2 { 0.065 } else { 0.025 },
                2,
            );
        }
    }
    write(cue, &samples)
}
fn write(cue: &str, samples: &[f32]) -> std::io::Result<()> {
    let mut out = BufWriter::new(File::create(format!("media/{cue}.wav"))?);
    let len = samples.len() as u32 * 2;
    out.write_all(b"RIFF")?;
    out.write_all(&(len + 36).to_le_bytes())?;
    out.write_all(b"WAVEfmt \x10\0\0\0\x01\0\x01\0")?;
    out.write_all(&RATE.to_le_bytes())?;
    out.write_all(&(RATE * 2).to_le_bytes())?;
    out.write_all(b"\x02\0\x10\0data")?;
    out.write_all(&len.to_le_bytes())?;
    for s in samples {
        out.write_all(&(((s * 1.6).tanh() * 28000.) as i16).to_le_bytes())?;
    }
    Ok(())
}

/// A tense, thin part for the fault, a rise for the code and the full band for
/// the fix. Clicks, keys and results sound at the times of the picture.
fn story(
    film: &str,
    length: f32,
    code: f32,
    fix: f32,
    end: f32,
    transpose: i32,
) -> std::io::Result<()> {
    let mut samples = vec![0f32; (length * RATE as f32) as usize];
    let mut add = |start: f32, gain: f32, decay: f32, wave: &dyn Fn(f32) -> f32| {
        let from = (start.max(0.) * RATE as f32) as usize;
        for (i, s) in samples
            .iter_mut()
            .skip(from)
            .take((decay * 7. * RATE as f32) as usize)
            .enumerate()
        {
            let t = i as f32 / RATE as f32;
            *s += gain * wave(t) * (t * 500.).min(1.) * (-t / decay).exp();
        }
    };
    let hz = |key: i32| 440. * 2f32.powf((key + transpose - 69) as f32 / 12.);
    let pluck = |f: f32| {
        move |t: f32| (TAU * f * t + 1.3 * (-14. * t).exp() * (TAU * f * 2. * t).sin()).sin()
    };
    let pad = |f: f32| {
        move |t: f32| {
            (TAU * f * t).sin() * 0.7
                + (TAU * f * 1.004 * t).sin() * 0.5
                + (TAU * f * 2. * t).sin() * 0.12
        }
    };
    let kick = |t: f32| (TAU * 50. * t - 5. * (-42. * t).exp()).sin();
    // Repeatable noise, brighter than white noise.
    let hash = |n: f32| ((n * 12.9898).sin() * 43758.547).fract();
    let noise = |t: f32| {
        let n = (t * RATE as f32).floor();
        hash(n) - hash(n - 1.)
    };
    let minor = [(38, [53, 57, 60]), (34, [53, 58, 62])];
    let major = [
        (41, [57, 60, 64]),
        (36, [55, 60, 64]),
        (38, [57, 60, 65]),
        (34, [57, 62, 65]),
    ];
    let mut beat = 0;
    while (beat as f32) * 0.5 < end {
        let t = beat as f32 * 0.5;
        let bar = beat / 4;
        let (bass, chord) = if t < code {
            minor[bar % 2]
        } else {
            major[bar % 4]
        };
        if t < code {
            add(t, 0.2, 0.16, &pluck(hz(bass)));
            add(t + 0.25, 0.05, 0.02, &noise);
        } else if t < fix {
            add(t, 0.22, 0.3, &pluck(hz(bass)));
            add(t, 0.1, 0.2, &pluck(hz(chord[beat % 3] + 12)));
            add(t + 0.25, 0.07, 0.15, &pluck(hz(chord[(beat + 1) % 3] + 12)));
        } else {
            add(t, 0.38, 0.1, &kick);
            add(t + 0.25, 0.09, 0.03, &noise);
            if beat % 2 == 1 {
                add(t, 0.13, 0.07, &noise);
            }
            add(t, 0.24, 0.2, &pluck(hz(bass)));
            add(t + 0.25, 0.16, 0.12, &pluck(hz(bass + 12)));
            add(t + 0.25, 0.08, 0.14, &pluck(hz(chord[beat % 3] + 12)));
        }
        if beat % 4 == 0 {
            for key in chord {
                add(t, if t < code { 0.035 } else { 0.06 }, 0.9, &pad(hz(key)));
            }
        }
        beat += 1;
    }
    for key in [34, 41, 53, 58] {
        add(end, 0.11, 0.8, &pad(hz(key)));
    }
    // A rush of air while the tunnel opens, as slow noise under a swell.
    let rush = |t: f32| {
        let n = t * 2400.;
        let (a, b) = (hash(n.floor()), hash(n.floor() + 1.));
        (a + (b - a) * n.fract()) * (t / 1.3).min(1.).powi(2)
    };
    add(end, 0.16, 0.9, &rush);
    for (i, key) in [41, 57, 60, 64, 69, 72].into_iter().enumerate() {
        let gain = if i == 0 { 0.3 } else { 0.1 };
        add(end + 1.5 + i as f32 * 0.04, gain, 1.7, &pad(hz(key)));
    }
    add(end + 1.5, 0.3, 0.12, &kick);
    add(end, 0.4, 0.12, &kick);
    for (t, hit) in cues::hits(film) {
        use cues::Hit::*;
        match hit {
            Click => {
                add(t, 0.3, 0.006, &noise);
                add(t + 0.07, 0.16, 0.005, &noise);
            }
            Key => add(t, 0.3, 0.016, &noise),
            Type => add(t, 0.13, 0.008, &noise),
            Dud => {
                add(t, 0.18, 0.012, &noise);
                add(t + 0.02, 0.3, 0.07, &pluck(82.));
            }
            Drop => add(t, 0.22, 0.07, &|t| {
                (TAU * 190. * t - 3. * (-30. * t).exp()).sin()
            }),
            Wrong => {
                add(t, 0.2, 0.22, &pluck(hz(56)));
                add(t + 0.14, 0.22, 0.3, &pluck(hz(50)));
            }
            Meow => add(t, 0.2, 0.4, &|t| {
                // The pitch goes up and down again in 0.6 s.
                let p = (t / 0.6).min(1.) * PI;
                let turn = TAU * (560. * t + 300. * 0.6 / PI * (1. - p.cos()));
                let open = p.sin();
                open * (turn.sin() + open * (2. * turn).sin() + 0.5 * (3. * turn).sin())
            }),
            Fixed => {
                for (i, key) in [77, 81, 84].into_iter().enumerate() {
                    add(t + i as f32 * 0.06, 0.13, 0.25, &pluck(hz(key)));
                }
            }
        }
    }
    // Spoken words as sung vowels. Each person has a different one.
    for (t, key, who) in cues::voices(film) {
        let f = hz(key);
        let [low, high] = [[750., 1250.], [450., 850.], [330., 2300.]][who];
        let near = |f: f32, peak: f32| (-((f - peak) / 260.).powi(2)).exp();
        let parts: Vec<(f32, f32)> = (1..=8)
            .map(|k| k as f32 * f)
            .map(|p| (p, 0.12 * f / p + near(p, low) + 0.5 * near(p, high)))
            .collect();
        let loud: f32 = parts.iter().map(|(_, a)| a * a).sum::<f32>().sqrt();
        add(t, 0.24, 0.24, &|t| {
            let bend = 0.12 * (TAU * 5.5 * t).sin() * (t * 5.).min(1.);
            parts.iter().map(|(p, a)| a / loud * (TAU * p * t + bend * p / f).sin()).sum()
        });
    }
    write(film, &samples)
}
