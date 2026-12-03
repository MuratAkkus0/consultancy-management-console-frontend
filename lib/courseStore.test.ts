import { getCourseById, getCourses, getMyCourses } from "./api/courses";
import { clearCourseCache, getAllCourses, loadCourseById, loadCourses, loadMyCourses } from "./courseStore";

jest.mock("./api/courses", () => ({ getCourses: jest.fn(), getCourseById: jest.fn(), getMyCourses: jest.fn() }));

const page = (data: unknown[], total: number) => ({ data, pagination: { page: 1, limit: 20, total } });

it("loads a page, caches it and returns the total", async () => {
  (getCourses as jest.Mock).mockResolvedValue(page([{ id: "k1" }], 7));

  await expect(loadCourses(1, 20, "c1")).resolves.toEqual({ data: [{ id: "k1" }], total: 7 });
  expect(getCourses).toHaveBeenCalledWith(1, 20, "c1");
  expect(getAllCourses()).toEqual([{ id: "k1" }]);

  clearCourseCache();
  expect(getAllCourses()).toEqual([]);
});

it("loads a single course and the student's own courses", async () => {
  (getCourseById as jest.Mock).mockResolvedValue({ id: "k1" });
  (getMyCourses as jest.Mock).mockResolvedValue(page([{ id: "k2" }], 1));

  await expect(loadCourseById("k1")).resolves.toEqual({ id: "k1" });
  await expect(loadMyCourses(2, 10)).resolves.toEqual({ data: [{ id: "k2" }], total: 1 });
  expect(getMyCourses).toHaveBeenCalledWith(2, 10);
});
