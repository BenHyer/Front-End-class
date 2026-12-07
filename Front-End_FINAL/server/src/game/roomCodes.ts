// Room codes: 4 letters, without I and O (they look like 1 and 0).
export const ROOM_CODE_LETTERS = "ABCDEFGHJKLMNPQRSTUVWXYZ";

export function generateRoomCode(taken: Set<string>): string {
  for (;;) {
    let code = "";
    for (let i = 0; i < 4; i++) code += ROOM_CODE_LETTERS[Math.floor(Math.random() * ROOM_CODE_LETTERS.length)];
    if (!taken.has(code)) return code;
  }
}
