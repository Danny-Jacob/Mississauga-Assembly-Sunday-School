import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import VisitorForm, { visitorSchema } from "../src/features/forms/VisitorForm";
import { Toasts } from "../src/components/Feedback";
import {
  ExerciseInput,
  initialAnswers,
} from "../src/features/challenges/ExerciseInput";
import { Player } from "../src/features/challenges/Play";
import type { Challenge, Exercise } from "../src/types";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
const defaults = {
  name: "",
  email: "",
  anonymous: false,
  category: "Bible and Scripture",
  message: "Please pray for us.",
  website: "",
};
describe("visitor forms", () => {
  it("validates optional email and permits anonymous submission without identity", () => {
    expect(
      visitorSchema(true).safeParse({ ...defaults, email: "invalid" }).success,
    ).toBe(false);
    expect(
      visitorSchema(true).safeParse({
        ...defaults,
        anonymous: true,
        email: "invalid",
      }).success,
    ).toBe(true);
    expect(
      visitorSchema(false).safeParse({ ...defaults, category: "other" })
        .success,
    ).toBe(false);
  });
  it("shows an inline error before sending a blank request", async () => {
    const fetch = vi.fn();
    vi.stubGlobal("fetch", fetch);
    render(<VisitorForm prayer />);
    fireEvent.click(screen.getByText("Send private request"));
    await screen.findByText("Please write at least 5 characters.");
    expect(fetch).not.toHaveBeenCalled();
  });
  it("disables pending submission and waits for a confirmed server response", async () => {
    let complete!: (v: Response) => void;
    const fetch = vi.fn(() => new Promise<Response>((r) => (complete = r)));
    vi.stubGlobal("fetch", fetch);
    render(
      <Toasts>
        <VisitorForm prayer />
      </Toasts>,
    );
    fireEvent.click(screen.getByLabelText("Submit anonymously"));
    expect(screen.queryByText("Name (optional)")).toBeNull();
    fireEvent.change(screen.getByRole("textbox", { name: /Prayer request/ }), {
      target: { value: defaults.message },
    });
    fireEvent.click(screen.getByLabelText("I agree to this use of my submission."));
    fireEvent.click(screen.getByText("Send private request"));
    await waitFor(() => expect(fetch).toHaveBeenCalledTimes(1));
    expect(
      (screen.getByRole("button", { name: /Sending/ }) as HTMLButtonElement)
        .disabled,
    ).toBe(true);
    expect(
      screen.queryByRole("heading", { name: /has been received/ }),
    ).toBeNull();
    complete(
      new Response(JSON.stringify({ data: { received: true } }), {
        status: 201,
      }),
    );
    await screen.findByRole("heading", { name: /has been received/ });
  });
  it("retains the question after a network failure", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<VisitorForm />);
    fireEvent.change(screen.getByRole("textbox", { name: "Your question" }), {
      target: { value: "What is a parable?" },
    });
    fireEvent.click(screen.getByLabelText("I agree to this use of my submission."));
    fireEvent.click(screen.getByText("Send for review"));
    await screen.findByRole("alert");
    expect(
      (
        screen.getByRole("textbox", {
          name: "Your question",
        }) as HTMLTextAreaElement
      ).value,
    ).toBe("What is a parable?");
    expect(
      screen.queryByText("Your question has been sent for review."),
    ).toBeNull();
  });
});
const q: Exercise = {
  id: "q1",
  prompt: "What comes first?",
  options: ["Last", "First"],
  left: [],
  hint: "Read it again.",
  multiple: false,
};
it("supports keyboard-operable sequence and matching controls", () => {
  const change = vi.fn();
  const { rerender } = render(
    <ExerciseInput
      type="sequence"
      q={q}
      value={initialAnswers("sequence", q)}
      change={change}
    />,
  );
  fireEvent.click(screen.getByRole("button", { name: "Move First up" }));
  expect(change).toHaveBeenCalledWith(["First", "Last"]);
  const match = { ...q, left: ["One", "Two"] };
  rerender(
    <ExerciseInput type="match" q={match} value={["", ""]} change={change} />,
  );
  fireEvent.change(screen.getByLabelText("Two"), { target: { value: "Last" } });
  expect(change).toHaveBeenCalledWith(["", "Last"]);
});
it("explains an incorrect challenge answer and lets a visitor retry", async () => {
  const c: Challenge = {
    id: "test",
    title: "Test activity",
    type: "boolean",
    difficulty: "Beginner",
    reference: "Luke 10",
    instructions: "Choose an answer.",
    lessonId: "",
    questions: [{ ...q, options: ["True", "False"] }],
  };
  const check = vi
    .fn()
    .mockResolvedValue({
      correct: false,
      incorrect: ["q1"],
      message: "Try once more.",
    });
  render(
    <MemoryRouter>
      <Toasts>
        <Player c={c} check={check} />
      </Toasts>
    </MemoryRouter>,
  );
  fireEvent.click(screen.getByLabelText("False"));
  fireEvent.click(screen.getByText("Check my answers"));
  await screen.findByText("Give this one another try.");
  fireEvent.click(screen.getByLabelText("True"));
  expect(screen.queryByText("Give this one another try.")).toBeNull();
  fireEvent.click(screen.getByText("Check my answers"));
  await waitFor(() => expect(check).toHaveBeenCalledTimes(2));
});
