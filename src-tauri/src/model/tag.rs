//! Las etiquetas y sus reglas de validación, aquí para que `db/` se quede solo con
//! SQL. Los campos van en `snake_case`, como `src/lib/types/index.ts`.

use serde::{Deserialize, Serialize};

use crate::errors::{AppError, Result};

/// Longitud máxima del nombre de una etiqueta, en caracteres (no bytes).
pub const MAX_NAME_LEN: usize = 32;

/// Etiqueta tal y como está registrada en la base de datos.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct Tag {
    pub id: i64,
    /// Nombre tal y como lo escribió el usuario, con sus mayúsculas.
    pub name: String,
    /// Color en formato `#RRGGBB`, siempre en mayúsculas.
    pub color: String,
    pub created_at: i64,
}

/// Etiqueta con su número de proyectos, aplanada: `project_count` va junto a sus campos.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, Deserialize)]
pub struct TagWithCount {
    #[serde(flatten)]
    pub tag: Tag,
    pub project_count: i64,
}

/// Caracteres que no se ven: espacios, los de ancho cero y el guion opcional.
fn is_invisible(c: char) -> bool {
    c.is_whitespace()
        || matches!(
            c,
            '\u{00AD}' | '\u{200B}' | '\u{200C}' | '\u{200D}' | '\u{2060}' | '\u{FEFF}'
        )
}

/// Marcas de dirección del texto y separadores de línea: cambian cómo se pinta lo que hay alrededor.
fn breaks_the_layout(c: char) -> bool {
    matches!(
        c,
        '\u{061C}'
            | '\u{200E}'
            | '\u{200F}'
            | '\u{202A}'..='\u{202E}'
            | '\u{2066}'..='\u{2069}'
            | '\u{2028}'
            | '\u{2029}'
    )
}

/// Recorta el nombre de una etiqueta y exige de 1 a [`MAX_NAME_LEN`] caracteres.
pub fn validate_name(raw: &str) -> Result<String> {
    let name = raw.trim_matches(is_invisible);

    // Un acento suelto no se ve sin una letra debajo.
    let visible = name
        .chars()
        .any(|c| !is_invisible(c) && !('\u{0300}'..='\u{036F}').contains(&c));
    if !visible {
        return Err(AppError::validation(
            "tag_name_empty",
            "el nombre de la etiqueta no puede estar vacío",
        ));
    }

    let len = name.chars().count();
    if len > MAX_NAME_LEN {
        return Err(AppError::validation(
            "tag_name_too_long",
            format!("el nombre de la etiqueta no puede pasar de {MAX_NAME_LEN} caracteres (tiene {len})"),
        )
        .with("max", MAX_NAME_LEN)
        .with("len", len));
    }

    // Romperían el chip, y nadie los escribe a propósito.
    if name.chars().any(|c| c.is_control() || breaks_the_layout(c)) {
        return Err(AppError::validation(
            "tag_name_control",
            "el nombre de la etiqueta no puede contener caracteres de control",
        ));
    }

    Ok(name.to_string())
}

/// Acepta `#RRGGBB` en cualquier caja y lo devuelve en mayúsculas.
pub fn normalize_color(raw: &str) -> Result<String> {
    let color = raw.trim();

    let invalid = || {
        AppError::validation(
            "tag_color_invalid",
            format!("el color debe tener el formato #RRGGBB, no «{color}»"),
        )
        .with("color", color)
    };

    let hex = color.strip_prefix('#').ok_or_else(invalid)?;
    if hex.len() != 6 || !hex.chars().all(|c| c.is_ascii_hexdigit()) {
        return Err(invalid());
    }

    // Una sola forma por color: la paleta del frontend se compara por igualdad.
    Ok(format!("#{}", hex.to_ascii_uppercase()))
}

/// Clave de unicidad sin mayúsculas, también las acentuadas (que el `lower()` de SQLite no baja).
pub fn name_key(name: &str) -> String {
    name.trim().to_lowercase()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn validate_name_trims_silently() {
        assert_eq!(validate_name("  cliente  ").unwrap(), "cliente");
    }

    #[test]
    fn validate_name_keeps_the_user_casing_and_inner_spaces() {
        assert_eq!(
            validate_name("Cliente Grande").unwrap(),
            "Cliente Grande",
            "ni se baja a minúsculas ni se colapsan los espacios interiores"
        );
    }

    #[test]
    fn validate_name_rejects_empty_and_whitespace_only() {
        assert!(validate_name("").is_err());
        assert!(validate_name("   ").is_err());
        assert!(validate_name("\t\n").is_err());
    }

    #[test]
    fn validate_name_counts_characters_not_bytes() {
        // 32 caracteres multibyte: 64 bytes, pero un nombre válido.
        let name = "ñ".repeat(MAX_NAME_LEN);
        assert_eq!(validate_name(&name).unwrap().chars().count(), MAX_NAME_LEN);

        let too_long = "ñ".repeat(MAX_NAME_LEN + 1);
        assert!(validate_name(&too_long).is_err());
    }

    #[test]
    fn validate_name_measures_after_trimming() {
        let padded = format!("  {}  ", "a".repeat(MAX_NAME_LEN));
        assert!(
            validate_name(&padded).is_ok(),
            "los espacios recortados no deben contar para el límite"
        );
    }

    #[test]
    fn validate_name_rejects_control_characters() {
        assert!(validate_name("cli\u{0000}ente").is_err());
        assert!(validate_name("cli\u{001F}ente").is_err());
        assert!(validate_name("cli\u{007F}ente").is_err());
        assert!(
            validate_name("cli\nente").is_err(),
            "un salto de línea interior también es un carácter de control"
        );
    }

    #[test]
    fn validate_name_rejects_names_with_nothing_visible() {
        // Espacios de ancho cero o acentos sueltos: una etiqueta que no se ve.
        for raw in [
            "\u{200B}",
            "\u{200B}\u{200C}\u{FEFF}",
            "\u{0301}\u{0301}",
            " \u{2060} ",
        ] {
            assert!(
                matches!(validate_name(raw), Err(AppError::Validation(_))),
                "{raw:?}"
            );
        }
    }

    #[test]
    fn validate_name_strips_invisible_characters_at_the_ends() {
        // Si no, «\u{200B}cliente» sería otra «cliente» idéntica a la vista.
        assert_eq!(validate_name("\u{200B}cliente\u{FEFF}").unwrap(), "cliente");
    }

    #[test]
    fn validate_name_rejects_bidi_controls_and_line_separators() {
        // U+202E da la vuelta al texto que lo sigue, también fuera del chip.
        for raw in [
            "\u{202E}etneilc",
            "a\u{2066}b",
            "a\u{200F}b",
            "a\u{2028}b",
            "a\u{2029}b",
        ] {
            assert!(
                matches!(validate_name(raw), Err(AppError::Validation(_))),
                "{raw:?}"
            );
        }
    }

    #[test]
    fn validate_name_keeps_emoji_joiners_and_accents_inside() {
        assert!(validate_name("👨\u{200D}👩\u{200D}👧").is_ok());
        assert_eq!(validate_name("cafe\u{0301}").unwrap(), "cafe\u{0301}");
    }

    #[test]
    fn normalize_color_uppercases_the_hex() {
        assert_eq!(normalize_color("#3b82f6").unwrap(), "#3B82F6");
        assert_eq!(normalize_color("  #3B82F6  ").unwrap(), "#3B82F6");
    }

    #[test]
    fn normalize_color_rejects_anything_that_is_not_rrggbb() {
        for raw in [
            "3B82F6",     // sin almohadilla
            "#3B82F",     // cinco dígitos
            "#3B82F6A",   // siete dígitos
            "#GGGGGG",    // no hexadecimal
            "rgb(0,0,0)", // otro formato
            "",
            "#",
            "#3B8 2F6", // espacio interior
        ] {
            assert!(
                normalize_color(raw).is_err(),
                "«{raw}» no debería aceptarse como color"
            );
        }
    }

    #[test]
    fn normalize_color_accepts_the_short_form_of_nothing() {
        // #RGB es válido en CSS pero no aquí: el esquema y el frontend asumen
        // siete caracteres para poder concatenar el alfa.
        assert!(normalize_color("#FFF").is_err());
    }

    #[test]
    fn name_key_ignores_case_and_surrounding_spaces() {
        assert_eq!(name_key("  Cliente  "), "cliente");
        assert_eq!(name_key("CLIENTE"), name_key("cliente"));
        assert_eq!(name_key("ÁRBOL"), name_key("árbol"));
    }
}
