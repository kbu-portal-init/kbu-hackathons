export function formatRole(role: string) {
    return role
        .toLowerCase()
        .split("_")
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
}

export function formatProgram(program: string) {
    return formatRole(program);
}
