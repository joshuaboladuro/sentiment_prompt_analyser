import { expect, test } from "vitest";
import { citedPassages, plainCitations, withoutCitations } from "./citations";

test("lists each cited passage once, lowest first", () => {
  expect(citedPassages("Late [4]. Early [1, 2], but rarely [2][3].")).toEqual([1, 2, 3, 4]);
});

test("finds no citations in other brackets", () => {
  expect(citedPassages("Late [sic] in 2026 (see 3).")).toEqual([]);
});

test("takes citations out with the space before them", () => {
  expect(withoutCitations("Parcels are late [1, 2]. Boxes too [3].")).toBe(
    "Parcels are late. Boxes too.",
  );
});

test("puts citations in other brackets into square ones", () => {
  expect(plainCitations("Delays are common【1】【2】. Boxes get wet 【4†source】.")).toBe(
    "Delays are common [1] [2]. Boxes get wet [4].",
  );
});
