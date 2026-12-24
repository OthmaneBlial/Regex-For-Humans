// Run regexes in Rust's regex crate. Lines in: base64 pattern, options, base64 text.
use base64::{engine::general_purpose::STANDARD, Engine};
use regex::Regex;
use std::io::{stdin, BufRead};

fn decode(text: &str) -> String {
    String::from_utf8(STANDARD.decode(text).unwrap()).unwrap()
}

fn main() {
    for line in stdin().lock().lines() {
        let line = line.unwrap();
        let parts: Vec<&str> = line.split('\t').collect();
        let mut pattern = decode(parts[0]);
        if !parts[1].is_empty() {
            pattern = format!("(?{}){}", parts[1], pattern);
        }
        match Regex::new(&pattern) {
            Err(error) => println!("!{}", STANDARD.encode(error.to_string())),
            Ok(regex) => match regex.captures(&decode(parts[2])) {
                None => println!("-"),
                Some(found) => println!(
                    "{}",
                    found
                        .iter()
                        .map(|group| group.map_or("~".into(), |group| STANDARD.encode(group.as_str())))
                        .collect::<Vec<String>>()
                        .join(",")
                ),
            },
        }
    }
}
