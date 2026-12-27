import { act, fireEvent, render, screen } from "@testing-library/react";
import { expect, test, vi } from "vitest";
import {
  NavProgressBar,
  NavProgressProvider,
  useNavTransition,
} from "@/components/commons/NavProgress";

vi.mock("next/navigation", () => ({ usePathname: () => "/search" }));

test("경로가 그대로인 이동도 끝나면 상단 바가 사라진다", async () => {
  let finish = () => {};
  function SearchButton() {
    const startTransition = useNavTransition();
    return (
      <button
        onClick={() =>
          startTransition(() => new Promise<void>((resolve) => { finish = resolve; }))
        }
      >
        검색
      </button>
    );
  }
  render(
    <NavProgressProvider>
      <NavProgressBar />
      <SearchButton />
    </NavProgressProvider>,
  );

  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  fireEvent.click(screen.getByRole("button", { name: "검색" }));
  expect(screen.getByRole("progressbar")).toBeInTheDocument();
  await act(async () => finish());
  expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
});
