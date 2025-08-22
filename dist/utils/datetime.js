export function toSqlDateTime(iso) {
    // "2025-08-23T10:00:00Z" -> "2025-08-23 10:00:00"
    return iso.replace('T', ' ').replace('Z', '').slice(0, 19);
}
