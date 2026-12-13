import { getTicketVerificationUrl } from "../utils/ticketVerification";

describe("getTicketVerificationUrl", () => {
  it("uses the current app origin by default", () => {
    expect(getTicketVerificationUrl("signed.token", "http://127.0.0.1:5173")).toBe(
      "http://127.0.0.1:5173/verify/signed.token",
    );
  });

  it("uses the configured public origin for tickets scanned on another device", () => {
    expect(
      getTicketVerificationUrl("signed/token", "http://127.0.0.1:5173", "http://192.168.1.20:5173/"),
    ).toBe("http://192.168.1.20:5173/verify/signed%2Ftoken");
  });

  it("ignores an empty configured origin", () => {
    expect(getTicketVerificationUrl("signed.token", "https://eventra.example", "  ")).toBe(
      "https://eventra.example/verify/signed.token",
    );
  });
});
