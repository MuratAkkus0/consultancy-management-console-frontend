import { act, renderHook, waitFor } from "@testing-library/react";
import { useChat } from "./useChat";
import { useConversationSocket } from "./useSocket";
import { getMessages, sendMessage } from "@/lib/api/conversations";
import type { Message } from "@/types/chat";

jest.mock("./useSocket", () => ({ useConversationSocket: jest.fn() }));
jest.mock("@/lib/api/conversations", () => ({ getMessages: jest.fn(), sendMessage: jest.fn() }));

type Callbacks = { onNew: (m: unknown) => void; onEdit: (m: unknown) => void; onDelete: (m: unknown) => void };

const socketMock = useConversationSocket as jest.Mock;
const getMessagesMock = getMessages as jest.Mock;
const sendMessageMock = sendMessage as jest.Mock;

let connected = true;
let callbacks: Callbacks;

const msg = (id: string, over: Partial<Message> = {}): Message => ({
  id,
  conversationId: "c1",
  senderId: "u2",
  body: `body ${id}`,
  readAt: null,
  createdAt: `2026-01-01T00:00:${id.padStart(2, "0").slice(-2)}.000Z`,
  updatedAt: "2026-01-01T00:00:00.000Z",
  deletedAt: null,
  ...over,
});

// The API returns newest first; the hook shows oldest first.
const pageOf = (...messages: Message[]) => ({ data: [...messages].reverse(), pagination: { page: 1, limit: 20, total: messages.length } });
const fullPage = (from: number) =>
  pageOf(...Array.from({ length: 20 }, (_, i) => msg(String(from + i))));
const ids = (messages: Message[]) => messages.map((m) => m.id);

beforeEach(() => {
  connected = true;
  getMessagesMock.mockReset();
  sendMessageMock.mockReset();
  socketMock.mockReset().mockImplementation((_id: string, cb: Callbacks) => {
    callbacks = cb;
    return { connected };
  });
});

async function renderLoaded(initial = pageOf(msg("1"), msg("2"))) {
  getMessagesMock.mockResolvedValueOnce(initial);
  const hook = renderHook(({ id }) => useChat(id, "me"), { initialProps: { id: "c1" as string | null } });
  await waitFor(() => expect(hook.result.current.loading).toBe(false));
  return hook;
}

describe("loading history", () => {
  it("loads the first page oldest-first and marks there is nothing more for a short page", async () => {
    const { result } = await renderLoaded();

    expect(getMessagesMock).toHaveBeenCalledWith("c1", 1, 20);
    expect(ids(result.current.messages)).toEqual(["1", "2"]);
    expect(result.current.hasMore).toBe(false);
  });

  it("does nothing without a conversation", () => {
    const { result } = renderHook(() => useChat(null, "me"));
    expect(getMessagesMock).not.toHaveBeenCalled();
    expect(result.current.messages).toEqual([]);
  });

  it("stays usable when the history request fails", async () => {
    getMessagesMock.mockRejectedValueOnce(new Error("500"));
    const { result } = renderHook(() => useChat("c1", "me"));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.messages).toEqual([]);
  });

  it("loads older pages in front of the current list", async () => {
    const { result } = await renderLoaded(fullPage(20));
    expect(result.current.hasMore).toBe(true);
    getMessagesMock.mockResolvedValueOnce(pageOf(msg("1")));

    await act(() => result.current.loadMore());

    expect(getMessagesMock).toHaveBeenLastCalledWith("c1", 2, 20);
    expect(result.current.messages[0].id).toBe("1");
    expect(result.current.messages).toHaveLength(21);
    expect(result.current.hasMore).toBe(false);

    await act(() => result.current.loadMore());
    expect(getMessagesMock).toHaveBeenCalledTimes(2);
  });
});

describe("send", () => {
  it("shows the message immediately, then replaces it with the server copy", async () => {
    const { result } = await renderLoaded(pageOf());
    let resolve!: (m: Message) => void;
    sendMessageMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));

    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send("  hello  ");
    });
    expect(sendMessageMock).toHaveBeenCalledWith("c1", "hello");
    expect(result.current.messages).toHaveLength(1);
    expect(result.current.messages[0]).toMatchObject({ senderId: "me", body: "hello" });
    expect(result.current.messages[0].id).toMatch(/^temp-/);

    await act(async () => {
      resolve(msg("9", { senderId: "me", body: "hello" }));
      await sending;
    });
    expect(ids(result.current.messages)).toEqual(["9"]);
  });

  it("does not duplicate when the socket broadcast arrives before the POST response", async () => {
    const { result } = await renderLoaded(pageOf());
    let resolve!: (m: Message) => void;
    sendMessageMock.mockReturnValueOnce(new Promise((r) => (resolve = r)));
    const real = msg("9", { senderId: "me", body: "hello" });

    let sending!: Promise<void>;
    act(() => {
      sending = result.current.send("hello");
    });
    act(() => callbacks.onNew(real));
    expect(ids(result.current.messages)).toEqual(["9"]);

    await act(async () => {
      resolve(real);
      await sending;
    });
    expect(ids(result.current.messages)).toEqual(["9"]);
  });

  it("removes the optimistic message when sending fails", async () => {
    const { result } = await renderLoaded(pageOf());
    sendMessageMock.mockRejectedValueOnce(new Error("403"));

    await act(() => result.current.send("hello"));

    expect(result.current.messages).toEqual([]);
  });

  it("ignores blank text", async () => {
    const { result } = await renderLoaded(pageOf());
    await act(() => result.current.send("   "));
    expect(sendMessageMock).not.toHaveBeenCalled();
  });
});

describe("socket events", () => {
  it("adds, edits and deletes messages of this conversation only", async () => {
    const { result } = await renderLoaded();

    act(() => callbacks.onNew(msg("3")));
    act(() => callbacks.onNew(msg("3")));
    act(() => callbacks.onNew(msg("4", { conversationId: "other" })));
    expect(ids(result.current.messages)).toEqual(["1", "2", "3"]);

    act(() => callbacks.onEdit(msg("2", { body: "edited" })));
    act(() => callbacks.onEdit(msg("1", { conversationId: "other", body: "nope" })));
    expect(result.current.messages[1].body).toBe("edited");
    expect(result.current.messages[0].body).toBe("body 1");

    act(() => callbacks.onDelete(msg("1")));
    act(() => callbacks.onDelete(msg("2", { conversationId: "other" })));
    expect(ids(result.current.messages)).toEqual(["2", "3"]);
  });
});

describe("reconnect", () => {
  it("refetches the latest page and merges missed and edited messages by id", async () => {
    const { result, rerender } = await renderLoaded();

    connected = false;
    rerender({ id: "c1" });
    getMessagesMock.mockResolvedValueOnce(pageOf(msg("2", { body: "edited" }), msg("3")));
    connected = true;
    rerender({ id: "c1" });

    await waitFor(() => expect(ids(result.current.messages)).toEqual(["1", "2", "3"]));
    expect(result.current.messages[1].body).toBe("edited");
    expect(getMessagesMock).toHaveBeenCalledTimes(2);
  });

  it("drops an optimistic copy that the refetch returns as a real message", async () => {
    const { result, rerender } = await renderLoaded(pageOf());
    sendMessageMock.mockReturnValueOnce(new Promise(() => {}));
    act(() => {
      void result.current.send("offline msg");
    });

    connected = false;
    rerender({ id: "c1" });
    getMessagesMock.mockResolvedValueOnce(pageOf(msg("7", { senderId: "me", body: "offline msg" })));
    connected = true;
    rerender({ id: "c1" });

    await waitFor(() => expect(ids(result.current.messages)).toEqual(["7"]));
  });
});

it("clears the list when switching conversations", async () => {
  const { result, rerender } = await renderLoaded();
  getMessagesMock.mockResolvedValueOnce(pageOf(msg("5", { conversationId: "c2" })));

  rerender({ id: "c2" });

  await waitFor(() => expect(ids(result.current.messages)).toEqual(["5"]));
  expect(getMessagesMock).toHaveBeenLastCalledWith("c2", 1, 20);
});
