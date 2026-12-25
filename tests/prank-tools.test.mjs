import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { normalizeInvite } from "../invite-codec.js";
import { MAP_HOSTS, buildMapLinks, mapQuery } from "../map-links.js";
import { PRANK_PRESETS, presetById } from "../presets.js";

test("every prank preset produces a valid disguised invitation", () => {
  const now = new Date(2026, 11, 25, 19, 0, 0); // Friday
  assert.equal(PRANK_PRESETS.length, 8);
  assert.equal(presetById("unknown"), null);

  for (const preset of PRANK_PRESETS) {
    const values = preset.build(now);
    const invite = normalizeInvite(values, { requireFields: preset.id !== "custom" });
    assert.ok(invite.personA || preset.id === "custom", `${preset.id} needs a first name`);
    assert.ok(invite.date, `${preset.id} needs a date`);
    if (preset.id !== "custom") {
      assert.ok(invite.personB && invite.venue && invite.reason, `${preset.id} needs the full disguise`);
    }
    assert.deepEqual(presetById(preset.id), preset);
  }

  const thursday = presetById("thursday").build(now);
  assert.equal(thursday.date, "2026-12-31"); // next Thursday
  assert.match(thursday.reason, /疯狂星期四/);
  assert.match(thursday.gift, /V我 ?50/);
});

test("map links stay on an allowlist of hosts and encode user text safely", () => {
  const invite = {
    venue: "海底捞 & <火锅>",
    address: "上海市黄浦区南京东路 100 号",
    coords: "",
  };
  const keywordLinks = buildMapLinks(invite);
  assert.equal(keywordLinks.length, 3);
  for (const link of keywordLinks) {
    const url = new URL(link.href);
    assert.ok(MAP_HOSTS.includes(url.hostname), `${url.hostname} should be allowlisted`);
    assert.doesNotMatch(url.href, /[<>]/);
    assert.match(decodeURIComponent(url.href), /海底捞/);
  }
  assert.equal(mapQuery(invite), "海底捞 & <火锅> · 上海市黄浦区南京东路 100 号");

  const pinnedLinks = buildMapLinks({ ...invite, coords: "116.397,39.908" });
  assert.equal(pinnedLinks.length, 3);
  assert.match(pinnedLinks[0].href, /position=116\.397%2C39\.908/);
  assert.match(pinnedLinks[1].href, /location=39\.908%2C116\.397/);
  assert.match(pinnedLinks[2].href, /ll=39\.908%2C116\.397/);
  for (const link of pinnedLinks) {
    assert.ok(MAP_HOSTS.includes(new URL(link.href).hostname));
  }
});

test("the map module contains no page-side network requests and only allowlisted hosts", async () => {
  const source = await readFile(new URL("../map-links.js", import.meta.url), "utf8");
  assert.doesNotMatch(source, /fetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  const hosts = [...source.matchAll(/https:\/\/([^/]+)\//g)].map((match) => match[1]);
  assert.ok(hosts.length > 0);
  assert.ok(hosts.every((host) => MAP_HOSTS.includes(host)), `unexpected hosts: ${hosts.join(", ")}`);
});

test("invitation page keeps the wedding cover and adds a reveal plus map jump", async () => {
  const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
  assert.match(html, /WEDDING INVITATION/);
  assert.match(html, /double-happiness/);
  assert.match(html, /class="double-happiness" aria-hidden="true">囍</);
  assert.match(html, /id="reveal-block"[^>]+hidden/);
  assert.match(html, /id="reveal-reason"/);
  assert.match(html, /id="reveal-gift"/);
  for (const id of ["amap", "baidu", "apple"]) {
    assert.match(html, new RegExp(`id="map-${id}"[^>]+target="_blank" rel="noopener noreferrer"`));
  }
  assert.match(html, /id="map-coords" name="coords"/);
  assert.match(html, /id="reveal-reason" name="reason"/);
  assert.match(html, /id="reveal-gift" name="gift"/);
});
