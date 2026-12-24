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
