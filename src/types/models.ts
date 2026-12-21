export type Prioriteta = 'nizka' | 'srednja' | 'visoka';

export type OpravilaPogled = 'dnevno' | 'tedensko' | 'vsa' | 'dokoncana';

export interface Uporabnik {
  id: number;
  ime: string;
  email: string;
  geslo_hash: string;
  ustvarjeno: string;
}

export interface UporabnikJavni {
  id: number;
  ime: string;
  email: string;
  ustvarjeno: string;
}

export interface Opravilo {
  id: number;
  uporabnik_id: number;
  naslov: string;
  opis: string | null;
  rok: string | null; // YYYY-MM-DD
  opomnik: string | null; // YYYY-MM-DD HH:mm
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

export interface NavadaZStatusom extends Navada {
  opravljeno_danes: boolean;
  zadnjih_7_dni: { datum: string; opravljeno: boolean }[];
}

export interface ApiPredpomnilnik {
  kljuc: string;
  podatki: string;
  potek_ob: string;
  ustvarjeno: string;
}

export interface PrehranskiIzdelek {
  barcode: string;
  ime: string;
  znamka: string | null;
  kcalNa100g: number | null;
  beljakovineNa100g: number | null;
  ogljikoviHidratiNa100g: number | null;
  mascobeNa100g: number | null;
}

export interface ApiRezultat<T> {
  podatki: T;
  izPredpomnilnika: boolean;
  zastarelo: boolean;
  opozorilo?: string;
}

export interface OsebniNapredek {
  stOpravil: number;
  stDokoncanihOpravil: number;
  delezOpravil: number;
  stNavad: number;
  stOpravljenihNavadDanes: number;
  delezNavadDanes: number;
  najdaljseZaporedje: number;
  stZOpomnikom: number;
  stZamujenih: number;
  atributi: {
    disciplina: number;
    doslednost: number;
    fokus: number;
  };
  ovr: number;
  stopnja: 'Začetnik' | 'Napredujoč' | 'Zanesljiv' | 'Mojster';
}
