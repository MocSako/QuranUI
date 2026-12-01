"use client";

import { Arcade } from "./Arcade";
import { Court } from "./Court";
import { Gallery } from "./Gallery";
import { Minarets } from "./Minarets";
import { Pilgrims } from "./Pilgrims";
import { Sky } from "./Sky";
import { Skyline } from "./Skyline";

/** Makkah-inspired world behind the existing book, stand and carpet. */
export function MakkahEnvironment() {
  return (
    <group>
      <Sky />
      <Gallery />
      <Court />
      <Pilgrims />
      <Arcade />
      <Minarets />
      <Skyline />
    </group>
  );
}
