import { act, renderHook } from "@testing-library/react";
import { io } from "socket.io-client";

type Handler = (...args: unknown[]) => void;

class FakeSocket {
  connected = false;
  id = "sock-1";
  io = { opts: { reconnection: true } as { reconnection: boolean } };
  handlers = new Map<string, Set<Handler>>();
  connect = jest.fn();
  disconnect = jest.fn();
  emit = jest.fn();
  removeAllListeners = jest.fn(() => this.handlers.clear());
  on(event: string, h: Handler) {
    if (!this.handlers.has(event)) this.handlers.set(event, new Set());
    this.handlers.get(event)!.add(h);
    return this;
  }
  off(event: string, h: Handler) {
    this.handlers.get(event)?.delete(h);
    return this;
  }
  fire(event: string, ...args: unknown[]) {
    for (const h of [...(this.handlers.get(event) ?? [])]) h(...args);
  }
  count(event: string) {
    return this.handlers.get(event)?.size ?? 0;
  }
}

let socket: FakeSocket;

jest.mock("socket.io-client", () => ({ io: jest.fn(() => socket) }));

import * as socketModule from "./useSocket";

// The module keeps a singleton socket; resetSocket() drops it between tests.
const load = () => socketModule;

beforeEach(() => {
  socket = new FakeSocket();
  (io as jest.Mock).mockClear();
  jest.spyOn(console, "log").mockImplementation(() => {});
});

afterEach(() => {
  socketModule.resetSocket();
  jest.restoreAllMocks();
});

describe("useSocket", () => {
  it("opens one websocket-only, credentialed connection to the same origin", () => {
    const { useSocket } = load();
    renderHook(() => useSocket());
    renderHook(() => useSocket());

    expect(io).toHaveBeenCalledTimes(1);
    expect(io).toHaveBeenCalledWith(
      "/",
      expect.objectContaining({ path: "/socket.io", withCredentials: true, autoConnect: false, transports: ["websocket"] })
    );
    expect(socket.connect).toHaveBeenCalled();
  });

  it("tracks connect and disconnect", () => {
    const { useSocket } = load();
    const { result } = renderHook(() => useSocket());
    expect(result.current.connected).toBe(false);

    act(() => socket.fire("connect"));
    expect(result.current.connected).toBe(true);

    act(() => socket.fire("disconnect", "transport close"));
    expect(result.current.connected).toBe(false);
  });

  it("stops reconnecting on an auth rejection and clears the error on the next connect", () => {
    const { useSocket } = load();
    const { result } = renderHook(() => useSocket());

    act(() => socket.fire("connect_error", new Error("Unauthorized.")));
    expect(result.current.authError).toBe("Unauthorized.");
    expect(socket.io.opts.reconnection).toBe(false);

    act(() => socket.fire("connect"));
    expect(result.current.authError).toBeNull();
  });

  it("keeps reconnecting on a non-auth connection error", () => {
    const { useSocket } = load();
    const { result } = renderHook(() => useSocket());

    act(() => socket.fire("connect_error", new Error("timeout")));
    expect(result.current.authError).toBeNull();
    expect(socket.io.opts.reconnection).toBe(true);
  });

  it("does not reconnect an already connected socket and removes its listeners on unmount", () => {
    socket.connected = true;
    const { useSocket } = load();
    const { unmount } = renderHook(() => useSocket());
    expect(socket.connect).not.toHaveBeenCalled();
    expect(socket.count("connect")).toBe(1);

    unmount();
    expect(socket.count("connect")).toBe(0);
    expect(socket.count("disconnect")).toBe(0);
    expect(socket.count("connect_error")).toBe(0);
  });
});

describe("resetSocket", () => {
  it("disconnects and drops the singleton so the next user gets a new handshake", () => {
    const mod = load();
    mod.resetSocket(); // no socket yet: no-op
    renderHook(() => mod.useSocket());
    const first = socket;

    mod.resetSocket();
    expect(first.disconnect).toHaveBeenCalled();
    expect(first.removeAllListeners).toHaveBeenCalled();

    socket = new FakeSocket();
    renderHook(() => mod.useSocket());
    expect(io).toHaveBeenCalledTimes(2);
  });
});

describe("useConversationSocket", () => {
  it("joins the room once connected and leaves it when the conversation changes", () => {
    const { useConversationSocket } = load();
    const { rerender } = renderHook(({ id }) => useConversationSocket(id, {}), {
      initialProps: { id: "c1" as string | null },
    });
    expect(socket.emit).not.toHaveBeenCalled();

    act(() => {
      socket.connected = true;
      socket.fire("connect");
    });
    expect(socket.emit).toHaveBeenCalledWith("conversation:join", "c1", expect.any(Function));

    rerender({ id: "c2" });
    expect(socket.emit).toHaveBeenCalledWith("conversation:leave", "c1", expect.any(Function));
    expect(socket.emit).toHaveBeenLastCalledWith("conversation:join", "c2", expect.any(Function));
  });

  it("does not emit leave on a dropped connection, and rejoins after reconnect", () => {
    const { useConversationSocket } = load();
    renderHook(() => useConversationSocket("c1", {}));
    act(() => {
      socket.connected = true;
      socket.fire("connect");
    });
    socket.emit.mockClear();

    act(() => {
      socket.connected = false;
      socket.fire("disconnect", "ping timeout");
    });
    expect(socket.emit).not.toHaveBeenCalled();

    act(() => {
      socket.connected = true;
      socket.fire("connect");
    });
    expect(socket.emit.mock.calls.map(([e]) => e)).toEqual(["conversation:join"]);
  });

  it("routes message events to the latest callbacks", () => {
    const { useConversationSocket } = load();
    const first = { onNew: jest.fn() };
    const second = { onNew: jest.fn(), onEdit: jest.fn(), onDelete: jest.fn() };
    const { rerender, unmount } = renderHook(({ cb }) => useConversationSocket("c1", cb), {
      initialProps: { cb: first as Record<string, jest.Mock> },
    });
    rerender({ cb: second });

    act(() => {
      socket.fire("message:new", { id: "m1" });
      socket.fire("message:edit", { id: "m1" });
      socket.fire("message:delete", { id: "m1" });
    });

    expect(first.onNew).not.toHaveBeenCalled();
    expect(second.onNew).toHaveBeenCalledWith({ id: "m1" });
    expect(second.onEdit).toHaveBeenCalledWith({ id: "m1" });
    expect(second.onDelete).toHaveBeenCalledWith({ id: "m1" });

    unmount();
    expect(socket.count("message:new")).toBe(0);
  });
});
