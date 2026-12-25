import { expect, test } from "vitest";
import { fitToBox, nearestPoint, projectToPlane, type Point } from "./projection";

function distance(a: number[], b: number[]): number {
  return Math.sqrt(a.reduce((sum, value, index) => sum + (value - b[index]) ** 2, 0));
}

test("keeps every distance when the vectors already lie on a plane", () => {
  const flat = [
    [0, 0, 5, 0],
    [3, 0, 5, 0],
    [0, 0, 5, 4],
    [1, 0, 5, 2],
  ];

  const { points, kept } = projectToPlane(flat);

  expect(kept).toBeCloseTo(1, 6);
  for (let a = 0; a < flat.length; a++) {
    for (let b = a + 1; b < flat.length; b++) {
      expect(distance(points[a], points[b])).toBeCloseTo(distance(flat[a], flat[b]), 6);
    }
  }
});

test("puts the widest spread along the first axis", () => {
  const { points } = projectToPlane([
    [-10, 0, 1],
    [10, 0, -1],
    [0, 2, 0],
    [0, -2, 0],
  ]);

  const widths = [0, 1].map((axis) => Math.max(...points.map((point) => Math.abs(point[axis]))));
  expect(widths[0]).toBeGreaterThan(widths[1]);
});

test("reports how much of the spread the plane leaves out", () => {
  const corners = [
    [1, 0, 0],
    [-1, 0, 0],
    [0, 1, 0],
    [0, -1, 0],
    [0, 0, 1],
    [0, 0, -1],
  ];

  expect(projectToPlane(corners).kept).toBeCloseTo(2 / 3, 6);
});

test("gives the same picture every time", () => {
  const vectors = [
    [0.2, 0.9, 0.1],
    [0.8, 0.1, 0.3],
    [0.4, 0.4, 0.7],
    [0.9, 0.2, 0.2],
  ];

  expect(projectToPlane(vectors)).toEqual(projectToPlane(vectors));
});

test("stacks identical vectors on one spot", () => {
  const { points, kept } = projectToPlane([
    [1, 2],
    [1, 2],
  ]);

  expect(points).toEqual([
    [0, 0],
    [0, 0],
  ]);
  expect(kept).toBe(0);
});

test("fits points inside the margins of a box on one shared scale", () => {
  const points: Point[] = [
    [-2, -1],
    [2, 1],
    [0, 0],
  ];

  const fitted = fitToBox(points, 100, 60, 10);

  expect(fitted[0]).toEqual([10, 50]);
  expect(fitted[1]).toEqual([90, 10]);
  expect(fitted[2]).toEqual([50, 30]);
});

test("centres a single point", () => {
  expect(fitToBox([[3, 7]], 100, 60, 10)).toEqual([[50, 30]]);
});

test("finds the point closest to a spot", () => {
  const points: Point[] = [
    [10, 10],
    [50, 30],
    [90, 50],
  ];

  expect(nearestPoint(points, 48, 35)).toBe(1);
  expect(nearestPoint(points, 100, 56)).toBe(2);
});
