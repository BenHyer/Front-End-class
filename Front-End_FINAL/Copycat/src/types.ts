export type Question = {
  id: string;
  text: string;
  order: number;
};

export type Deck = {
    id: string;
    title: string;
    topic: string;
    isDefault: boolean;
    ownerId: string | null;
    questions: Question[];
};

export type Player = {
    playerId: string;
    socketId: string;
    nickname: string;
};