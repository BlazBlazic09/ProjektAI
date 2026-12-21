export type Prioriteta = 'nizka' | 'srednja' | 'visoka';

export interface Uporabnik {
  id: number;
  ime: string;
  email: string;
  geslo_hash: string;
  ustvarjeno: string;
}

export interface Opravilo {
  id: number;
  uporabnik_id: number;
  naslov: string;
  opis: string | null;
  rok: string | null;
  opomnik: string | null;
  dokoncano: number; // 0 ali 1 v SQLite
  prioriteta: Prioriteta;
  ustvarjeno: string;
  posodobljeno: string;
}

export interface Navada {
  id: number;
  uporabnik_id: number;
  naziv: string;
  cilj_dnevno: number;
  zaporedje: number;
  ustvarjeno: string;
}

export interface NavadaDan {
  id: number;
  navada_id: number;
  datum: string; // YYYY-MM-DD
  opravljeno: number; // 0 ali 1
}

export interface ApiPredpomnilnik {
  kljuc: string;
  podatki: string;
  potek_ob: string;
  ustvarjeno: string;
}
