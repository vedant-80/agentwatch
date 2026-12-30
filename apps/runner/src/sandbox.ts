import type { Page, Route, WebSocketRoute } from "playwright";
import { storeOrigin } from "../../../local-servers.ts";

/** The only document the runner may load. */
export const fixture = `${storeOrigin}/?fixture=bot`;

/**
 * Name: fixtureOnly
 * Purpose: Allow the fixed store document and its local assets, refusing redirects.
 * Inputs:
 *   - route: Playwright Route intercepted in the isolated context.
 *
 * Output:
 *   - Promise<void> that resolves when the request is fulfilled or blocked.
 */
async function fixtureOnly(route: Route) {
  const request = route.request();
  const url = request.url();
  const allowed = request.resourceType() === "document"
    ? url === fixture && !request.frame().parentFrame()
    : new URL(url).origin === storeOrigin && ["script", "stylesheet", "image"].includes(request.resourceType());
  if (request.method() !== "GET" || !allowed) return route.abort();
  const response = await route.fetch({ maxRedirects: 0 });
  if (!response.ok()) return route.abort();
  await route.fulfill({ response });
}

/**
 * Name: blockSocket
 * Purpose: Keep the fixture disconnected from WebSocket servers including Vite hot reload.
 * Inputs:
 *   - socket: WebSocketRoute intercepted before connecting.
 *
 * Output:
 *   - Promise<void> that resolves when the unwanted connection closes.
 */
async function blockSocket(socket: WebSocketRoute) {
  await socket.close();
}

/**
 * Name: closePopup
 * Purpose: Close any extra browser window created by the fixture.
 * Inputs:
 *   - popup: Page opened in the run context.
 *
 * Output:
 *   - Promise<void> that resolves when the popup closes.
 */
async function closePopup(popup: Page) {
  await popup.close();
}

/**
 * Name: confine
 * Purpose: Restrict a page's context to the fixture and its local assets, closing popups and sockets.
 * Inputs:
 *   - page: Playwright Page whose context should be confined before navigation.
 *
 * Output:
 *   - Promise<void> that resolves when the request and WebSocket guards are installed.
 */
export async function confine(page: Page): Promise<void> {
  page.on("popup", closePopup);
  await page.context().route("**/*", fixtureOnly);
  await page.context().routeWebSocket("**/*", blockSocket);
}
