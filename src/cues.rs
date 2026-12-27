//! Event times in seconds. The pictures and the score both read this file.
#![allow(dead_code)]

#[derive(Clone, Copy, PartialEq)]
pub enum Hit {
    Click,
    Key,
    Dud,
    Type,
    Drop,
    Fixed,
    Wrong,
    Meow,
}
use Hit::*;

pub mod intro {
    pub const LENGTH: f32 = 35.;
    pub const DELETE: f32 = 1.;
    pub const SEARCH: f32 = 3.5;
    pub const TYPING: f32 = 4.25;
    pub const MESSAGE: f32 = 6.75;
    pub const CLOSE: f32 = 8.5;
    pub const COMMAND: f32 = 10.;
    pub const FILES: [f32; 3] = [11.25, 11.75, 12.25];
    pub const FIX_UNDO: f32 = 14.;
    pub const DELETE_2: f32 = 15.25;
    pub const UNDO: f32 = 16.;
    pub const FIX_SEARCH: f32 = 17.5;
    pub const TYPING_2: f32 = 18.25;
    pub const REQUEST: f32 = 19.7;
    pub const FIX_CLOSE: f32 = 21.;
    pub const CLOSE_2: f32 = 22.;
    pub const STAY: f32 = 23.25;
    pub const SOURCE: f32 = 24.;
    pub const EDIT: f32 = 25.5;
    pub const CATALOG: f32 = 27.;
    pub const END: f32 = 29.5;
}
pub mod undo {
    pub const LENGTH: f32 = 18.;
    pub const DRAG: f32 = 0.5;
    pub const CLEAR: f32 = 2.;
    pub const CODE: f32 = 4.5;
    pub const EXTEND: f32 = 5.;
    pub const CALL: f32 = 6.;
    pub const UNDO: f32 = 7.5;
    pub const UNDO_DRAG: f32 = 9.5;
    pub const REDO: f32 = 11.;
    pub const END: f32 = 12.5;
}
pub mod debounce {
    pub const LENGTH: f32 = 19.5;
    pub const TYPING: f32 = 0.75;
    pub const LATE: f32 = 4.;
    pub const CODE: f32 = 6.;
    pub const EXTEND: f32 = 7.;
    pub const CALL: f32 = 8.25;
    pub const TYPING_2: f32 = 9.75;
    pub const SAVE: f32 = 11.75;
    pub const SAVED: f32 = 12.5;
    pub const END: f32 = 14.;
}
pub mod scroll {
    pub const LENGTH: f32 = 20.;
    pub const DOWN: f32 = 0.25;
    pub const PAY: [f32; 3] = [2., 2.75, 3.25];
    pub const MAP: f32 = 4.;
    pub const CODE: f32 = 6.;
    pub const EXTEND: f32 = 6.5;
    pub const CALL: f32 = 7.75;
    pub const PAY_2: f32 = 10.;
    pub const FOCUS: f32 = 10.5;
    pub const TYPING: f32 = 11.5;
    pub const ENTER: f32 = 13.25;
    pub const END: f32 = 14.5;
}
pub mod refetch {
    pub const LENGTH: f32 = 20.;
    /// Leave the tab, she buys, come back, tap an item.
    pub const FIRST: [f32; 4] = [0.75, 2., 3.25, 4.75];
    pub const CODE: f32 = 6.5;
    pub const EXTEND: f32 = 7.;
    pub const CALL: f32 = 8.25;
    pub const SECOND: [f32; 4] = [9.5, 10.5, 11.5, 13.25];
    pub const FRESH: f32 = 12.;
    pub const END: f32 = 14.5;
}
pub mod timer {
    pub const LENGTH: f32 = 20.;
    /// Start the timer, close the laptop, open it.
    pub const FIRST: [f32; 3] = [0.5, 2.75, 4.5];
    pub const CODE: f32 = 7.;
    pub const EXTEND: f32 = 7.5;
    pub const CALL: f32 = 8.5;
    pub const SECOND: [f32; 3] = [9.5, 10.75, 12.];
    pub const RUN: f32 = 12.75;
    pub const READY: f32 = 13.5;
    pub const END: f32 = 14.5;
}
pub mod loading {
    pub const LENGTH: f32 = 18.;
    /// Seconds that a fast and a slow mail need.
    pub const FAST: f32 = 0.1;
    pub const LONG: f32 = 1.25;
    pub const FIRST: [f32; 4] = [0.75, 1.5, 2.25, 3.];
    pub const CODE: f32 = 4.5;
    pub const EXTEND: f32 = 5.;
    pub const CALL: f32 = 6.25;
    pub const SECOND: [f32; 3] = [7.75, 8.25, 8.75];
    pub const SLOW: f32 = 10.;
    pub const SPIN: f32 = SLOW + 0.3;
    pub const END: f32 = 12.5;
}
pub mod agent {
    pub const LENGTH: f32 = 18.;
    pub const AIM: f32 = 1.;
    pub const SHIFT: f32 = 2.25;
    pub const CLICKS: [f32; 2] = [2.75, 3.25];
    pub const CODE: f32 = 5.5;
    pub const EXTEND: f32 = 6.;
    pub const CALL: f32 = 7.25;
    pub const ASK: f32 = 8.5;
    pub const SEND: f32 = 9.5;
    pub const SHIFT_2: f32 = 9.75;
    pub const DONE: f32 = 10.75;
    pub const END: f32 = 12.5;
}
pub mod tweakpane {
    pub const LENGTH: f32 = 20.;
    pub const RUNS: [f32; 3] = [0.5, 2.75, 5.];
    pub const EDITS: [f32; 2] = [1.75, 4.];
    pub const CODE: f32 = 6.5;
    pub const EXTEND: f32 = 7.;
    pub const CALL: f32 = 8.25;
    pub const LOOPS: [f32; 4] = [9.75, 11., 12.25, 13.5];
    pub const DRAG: f32 = 10.5;
    pub const PASS: f32 = 13.25;
    pub const END: f32 = 14.5;
}
pub mod copy {
    pub const LENGTH: f32 = 20.;
    /// Press Copy, paste, send.
    pub const FIRST: [f32; 3] = [1., 2.75, 3.25];
    pub const REFUSED: f32 = 4.75;
    pub const CODE: f32 = 6.5;
    pub const EXTEND: f32 = 7.;
    pub const CALL: f32 = 8.25;
    pub const SECOND: [f32; 3] = [9.5, 12.75, 13.25];
    /// Select the address, press the keys.
    pub const HAND: [f32; 2] = [11., 11.75];
    pub const END: f32 = 14.5;
}
pub mod errors {
    pub const LENGTH: f32 = 20.5;
    pub const BOOK: f32 = 0.75;
    pub const TYPING: f32 = 3.;
    pub const STALE: f32 = 4.;
    pub const CODE: f32 = 6.;
    pub const EXTEND: f32 = 6.5;
    pub const CALL: f32 = 7.5;
    pub const BOOK_2: f32 = 9.;
    pub const TYPING_2: f32 = 10.5;
    pub const LOST: f32 = 11.5;
    pub const BOOK_3: f32 = 12.;
    pub const BACK: f32 = 13.;
    pub const BOOK_4: f32 = 13.75;
    pub const END: f32 = 15.;
}
pub mod autosave {
    pub const LENGTH: f32 = 20.;
    /// The first letter, the page closes, the meal comes.
    pub const FIRST: [f32; 3] = [0.75, 2.75, 3.5];
    pub const CODE: f32 = 6.;
    pub const EXTEND: f32 = 6.5;
    pub const CALL: f32 = 7.75;
    pub const SECOND: [f32; 3] = [9., 11.75, 12.5];
    /// Half a second after the last letter.
    pub const SAVE: f32 = 10.25;
    pub const SAVED: f32 = 10.5;
    pub const END: f32 = 14.5;
}
pub mod queue {
    pub const LENGTH: f32 = 20.5;
    /// The three taps on Play.
    pub const FIRST: [f32; 3] = [0.75, 1.25, 1.75];
    pub const CODE: f32 = 5.;
    pub const LINES: [f32; 3] = [5.25, 6.25, 6.75];
    pub const SECOND: [f32; 3] = [8., 8.5, 9.];
    /// Seconds that one voice message needs.
    pub const VOICE: f32 = 2.;
    /// When each word starts in its message, and its note in the score.
    pub const WORDS: [&[(f32, i32)]; 3] = [
        &[(0., 69), (0.5, 72), (1., 77)],
        &[(0., 79), (0.5, 76), (0.75, 74), (1.25, 72)],
        &[(0., 74), (0.5, 76), (1., 77)],
    ];
    /// With the queue, a message starts when the one before it ends.
    pub const fn turn(i: usize) -> f32 {
        SECOND[0] + VOICE * i as f32
    }
    pub const DONE: f32 = turn(3);
    pub const END: f32 = 15.;
}
pub mod send {
    pub const LENGTH: f32 = 23.;
    pub const TYPING: f32 = 0.5;
    pub const SEND: f32 = 1.75;
    pub const UNDO: f32 = 3.75;
    pub const CODE: f32 = 6.;
    pub const EXTEND: f32 = 6.5;
    pub const CALL: f32 = 7.75;
    pub const SEND_2: f32 = 9.;
    pub const UNDO_2: f32 = 10.75;
    /// Change the address from the team to Mia.
    pub const SWITCH: f32 = 11.75;
    pub const SEND_3: f32 = 12.75;
    /// The same time as `delayMs` in the code.
    pub const DELAY: f32 = 3.;
    pub const SENT: f32 = SEND_3 + DELAY;
    /// Seconds from a request to the first phone.
    pub const FLIGHT: f32 = 0.5;
    pub const END: f32 = 17.5;
}
pub mod confirm {
    pub const LENGTH: f32 = 24.;
    pub const PAW: f32 = 1.75;
    pub const SOUP: f32 = 3.5;
    pub const CODE: f32 = 5.5;
    pub const LINES: [f32; 3] = [6., 7.25, 8.25];
    pub const PAW_2: f32 = 9.5;
    /// The cat looks for the pizza on the plate.
    pub const PATS: [f32; 2] = [12., 12.75];
    /// The question stays for five seconds, the default of the item.
    pub const QUIET: f32 = PAW_2 + 5.;
    pub const PIZZA: f32 = 15.25;
    pub const TAPS: [f32; 2] = [16.5, 17.25];
    pub const END: f32 = 18.5;
}
pub mod follow {
    pub const LENGTH: f32 = 22.5;
    pub const DRAG: f32 = 0.75;
    pub const DRAG_AGAIN: f32 = 3.;
    pub const NEW: [f32; 3] = [2.5, 3.5, 4.25];
    pub const DIGITS: [f32; 4] = [2., 4.75, 5., 5.25];
    pub const BAD: f32 = 5.5;
    pub const CODE: f32 = 7.;
    pub const LINES: [f32; 3] = [7.25, 8.25, 9.25];
    pub const DRAG_2: f32 = 10.5;
    pub const NEW_2: [f32; 3] = [12., 12.5, 13.];
    pub const DIGITS_2: [f32; 4] = [11.75, 12.25, 12.75, 13.25];
    pub const OPEN: f32 = 13.5;
    pub const DOWN: f32 = 15.;
    pub const FOOD: f32 = 15.75;
    pub const END: f32 = 17.;
}

pub mod pressed {
    pub const LENGTH: f32 = 22.;
    pub const FIRST: f32 = 0.5;
    pub const CODE: f32 = 6.5;
    pub const LINES: [f32; 3] = [6.75, 7.875, 9.];
    pub const SECOND: f32 = 10.5;
    // Seconds after P goes down in either take.
    pub const ZOOM: f32 = 1.5;
    pub const RELEASE: f32 = 2.75;
    pub const DRAG: f32 = 3.75;
    pub const END: f32 = 16.5;
}

/// Start, note and person of each spoken word.
pub fn voices(film: &str) -> Vec<(f32, i32, usize)> {
    if film != "queue" {
        return vec![];
    }
    let mut all = vec![];
    for (i, words) in queue::WORDS.iter().enumerate() {
        for start in [queue::FIRST[i], queue::turn(i)] {
            all.extend(words.iter().map(|(at, note)| (start + at, *note, i)));
        }
    }
    all
}

pub fn hits(film: &str) -> Vec<(f32, Hit)> {
    let mut all = vec![];
    let typing = |from: f32, letters: usize, gap: f32| {
        (0..letters)
            .map(|i| (from + i as f32 * gap, Type))
            .collect::<Vec<_>>()
    };
    match film {
        "intro" => {
            use intro::*;
            all.extend(typing(TYPING, 10, 0.125));
            all.extend(typing(TYPING_2, 10, 0.125));
            all.extend(typing(COMMAND + 0.25, 8, 0.0625));
            all.extend(FILES.map(|t| (t, Drop)));
            all.extend([
                (DELETE, Click),
                (1.75, Dud),
                (2.25, Dud),
                (2.75, Dud),
                (CLOSE, Click),
                (CLOSE + 0.12, Wrong),
                (DELETE_2, Click),
                (UNDO, Key),
                (UNDO, Fixed),
                (REQUEST, Fixed),
                (CLOSE_2, Click),
                (CLOSE_2 + 0.1, Drop),
                (STAY, Click),
                (STAY, Fixed),
                (EDIT, Key),
            ]);
        }
        "undo" => {
            use undo::*;
            all.extend(typing(EXTEND, 10, 0.0625));
            all.extend(typing(CALL, 6, 0.0625));
            all.extend([
                (DRAG, Click),
                (CLEAR, Click),
                (CLEAR + 0.1, Wrong),
                (2.75, Dud),
                (3.25, Dud),
                (3.75, Dud),
                (UNDO, Key),
                (UNDO, Fixed),
                (UNDO_DRAG, Key),
                (UNDO_DRAG + 0.05, Drop),
                (REDO, Key),
                (REDO + 0.05, Drop),
            ]);
        }
        "scroll" => {
            use scroll::*;
            all.extend(PAY.map(|t| (t, Dud)));
            all.extend(typing(EXTEND, 14, 0.0625));
            all.extend(typing(CALL, 15, 0.0625));
            all.extend(typing(TYPING, 13, 0.125));
            all.extend([
                (MAP + 0.5, Wrong),
                (PAY_2, Click),
                (FOCUS, Drop),
                (ENTER, Key),
                (ENTER + 0.1, Fixed),
            ]);
        }
        "refetch" => {
            use refetch::*;
            all.extend(FIRST.map(|t| (t, Click)));
            all.extend(SECOND.map(|t| (t, Click)));
            all.extend(typing(EXTEND, 16, 0.0625));
            all.extend(typing(CALL, 14, 0.0625));
            all.extend([
                (FIRST[1] + 0.35, Drop),
                (FIRST[3] + 0.35, Wrong),
                (SECOND[1] + 0.35, Drop),
                (FRESH, Fixed),
                (SECOND[3] + 0.35, Drop),
            ]);
        }
        "timer" => {
            use timer::*;
            for [start, close, open] in [FIRST, SECOND] {
                all.extend([(start, Click), (close + 0.3, Drop), (open, Drop)]);
            }
            all.extend(typing(EXTEND, 10, 0.0625));
            all.extend(typing(CALL, 7, 0.0625));
            all.extend([1.5, 2.5, 5.25, 6.25, 10.5].map(|t| (t, Type)));
            all.extend([(FIRST[2] + 0.5, Wrong), (READY, Fixed)]);
        }
        "loading" => {
            use loading::*;
            all.extend(FIRST.map(|t| (t, Click)));
            all.extend(FIRST.map(|t| (t + 0.05, Dud)));
            all.extend(SECOND.map(|t| (t, Click)));
            all.extend(typing(EXTEND, 15, 0.0625));
            all.extend(typing(CALL, 11, 0.0625));
            all.extend([(SLOW, Click), (SPIN, Drop), (SLOW + LONG, Fixed)]);
        }
        "agent" => {
            use agent::*;
            all.extend(CLICKS.map(|t| (t, Click)));
            all.extend(typing(EXTEND, 15, 0.0625));
            all.extend(typing(CALL, 8, 0.0625));
            all.extend([
                (SHIFT, Drop),
                (CLICKS[1] + 0.15, Wrong),
                (ASK, Drop),
                (SEND, Key),
                (SHIFT_2, Drop),
                (DONE, Fixed),
            ]);
        }
        "tweakpane" => {
            use tweakpane::*;
            for edit in EDITS {
                all.extend(typing(edit, 3, 0.125));
                all.push((edit + 0.5, Key));
            }
            all.extend(RUNS.map(|t| (t + 0.5, Dud)));
            all.extend(typing(EXTEND, 18, 0.0625));
            all.extend(typing(CALL, 15, 0.0625));
            all.extend([
                (LOOPS[0] + 0.5, Dud),
                (DRAG, Click),
                (LOOPS[1] + 0.5, Dud),
                (PASS - 0.1, Fixed),
            ]);
        }
        "copy" => {
            use copy::*;
            all.extend(typing(EXTEND, 17, 0.0625));
            all.extend(typing(CALL, 7, 0.0625));
            all.extend([
                (FIRST[0], Click),
                (FIRST[1], Key),
                (FIRST[2], Key),
                (FIRST[2] + 0.2, Wrong),
                (REFUSED, Dud),
                (SECOND[0], Click),
                (SECOND[0] + 0.05, Dud),
                (HAND[0], Click),
                (HAND[1], Key),
                (HAND[1] + 0.05, Drop),
                (SECOND[1], Key),
                (SECOND[2], Key),
                (SECOND[2] + 0.1, Fixed),
            ]);
        }
        "errors" => {
            use errors::*;
            all.extend(typing(TYPING, 3, 0.2));
            all.extend(typing(TYPING_2, 3, 0.2));
            all.extend(typing(EXTEND, 10, 0.0625));
            all.extend(typing(CALL, 13, 0.0625));
            all.extend([
                (BOOK, Click),
                (BOOK + 0.1, Wrong),
                (STALE, Wrong),
                (BOOK_2, Click),
                (BOOK_2 + 0.05, Drop),
                (BOOK_3, Click),
                (BOOK_3 + 0.1, Dud),
                (BOOK_4, Click),
                (BOOK_4 + 0.1, Fixed),
            ]);
        }
        "autosave" => {
            use autosave::*;
            all.extend(typing(FIRST[0], 7, 0.125));
            all.extend(typing(SECOND[0], 7, 0.125));
            all.extend(typing(EXTEND, 16, 0.0625));
            all.extend(typing(CALL, 7, 0.0625));
            all.extend([
                (FIRST[1], Click),
                (FIRST[2] + 0.35, Drop),
                (FIRST[2] + 0.5, Wrong),
                (SAVED, Fixed),
                (SECOND[1], Click),
                (SECOND[2] + 0.35, Drop),
                (SECOND[2] + 0.5, Fixed),
            ]);
        }
        "queue" => {
            use queue::*;
            all.extend(FIRST.map(|t| (t, Click)));
            all.extend(SECOND.map(|t| (t, Click)));
            all.extend(typing(LINES[0], 13, 0.0625));
            all.extend(typing(LINES[1], 8, 0.0625));
            all.extend(typing(LINES[2], 17, 0.0625));
            all.extend([(FIRST[2] + VOICE + 0.25, Wrong), (DONE, Fixed)]);
        }
        "send" => {
            use send::*;
            all.extend(typing(TYPING, 8, 0.1));
            all.extend(typing(EXTEND, 19, 0.0625));
            all.extend(typing(CALL, 9, 0.0625));
            all.extend([SEND, UNDO, SEND_2, UNDO_2, SWITCH, SEND_3].map(|t| (t, Click)));
            all.extend([
                (SEND + FLIGHT, Drop),
                (SEND + FLIGHT + 0.25, Wrong),
                (UNDO + 0.25, Dud),
                (UNDO_2 + 0.1, Fixed),
                (SENT + FLIGHT + 0.25, Fixed),
            ]);
        }
        "confirm" => {
            use confirm::*;
            all.extend(typing(LINES[0], 17, 0.0625));
            all.extend(typing(LINES[1], 14, 0.0625));
            all.extend(typing(LINES[2], 15, 0.0625));
            all.extend(TAPS.map(|t| (t, Click)));
            all.extend(PATS.map(|t| (t, Drop)));
            all.extend([
                (PAW - 0.75, Meow),
                (PAW, Dud),
                (PAW + 0.2, Wrong),
                (SOUP + 0.1, Drop),
                (PAW_2 - 0.75, Meow),
                (PAW_2, Dud),
                (QUIET, Fixed),
                (PIZZA + 0.1, Drop),
                (TAPS[1] + 0.1, Drop),
            ]);
        }
        "pressed" => {
            use pressed::*;
            for (line, keys) in LINES.into_iter().zip([16, 15, 14]) {
                all.extend(typing(line, keys, 0.0625));
            }
            for start in [FIRST, SECOND] {
                all.extend([
                    (start, Key),
                    (start + ZOOM, Click),
                    (start + RELEASE, Drop),
                    (start + DRAG, Click),
                ]);
            }
            all.extend([(FIRST + DRAG + 0.25, Wrong), (SECOND + DRAG + 0.25, Fixed)]);
        }
        "follow" => {
            use follow::*;
            all.extend(typing(LINES[0], 13, 0.0625));
            all.extend(typing(LINES[1], 14, 0.0625));
            all.extend(typing(LINES[2], 18, 0.0625));
            all.extend(NEW.map(|t| (t, Drop)));
            all.extend(NEW_2.map(|t| (t, Drop)));
            all.extend(DIGITS.map(|t| (t, Key)));
            all.extend(DIGITS_2.map(|t| (t, Key)));
            all.extend([(BAD, Wrong), (OPEN, Fixed), (DOWN, Click), (FOOD, Drop)]);
        }
        _ => {
            use debounce::*;
            all.extend(typing(TYPING, 7, 0.25));
            all.extend(typing(EXTEND, 10, 0.0625));
            all.extend(typing(CALL, 6, 0.0625));
            all.extend(typing(TYPING_2, 7, 0.25));
            all.extend([(LATE, Wrong), (SAVE, Drop), (SAVED, Fixed)]);
        }
    }
    all
}
