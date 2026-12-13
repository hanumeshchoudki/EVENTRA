import { getEventShareData } from "../utils/share";

describe("getEventShareData", () => {
  it("uses the event name, description, and page URL", () => {
    expect(
      getEventShareData(
        { name: "Live Tonight", description: "  An evening of live music.  " },
        "https://eventra.example/events/42",
      ),
    ).toEqual({
      title: "Live Tonight",
      text: "An evening of live music.",
      url: "https://eventra.example/events/42",
    });
  });

  it("omits a blank description instead of adding share copy", () => {
    expect(getEventShareData({ name: "Live Tonight", description: "   " }, "https://eventra.example/events/42"))
      .toEqual({ title: "Live Tonight", url: "https://eventra.example/events/42" });
  });
});
