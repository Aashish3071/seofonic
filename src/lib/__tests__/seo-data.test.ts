import {afterEach, expect, it, vi} from "vitest";
import {keywordProvider, research} from "@/lib/seo/keywords";
import {consoleConfig, consoleScope, exchange, open, seal} from "@/lib/seo/console";
import {checkPropertyAccess, fetchQueryDays} from "@/lib/engine/sources/searchConsole";
import {randomBytes} from "node:crypto";

const env = {GOOGLE_ADS_CUSTOMER_ID:"123-456-7890", GOOGLE_ADS_CLIENT_ID:"id",
  GOOGLE_ADS_CLIENT_SECRET:"secret", GOOGLE_ADS_REFRESH_TOKEN:"refresh"};
const input = {env, country:"US",language:"en",seeds:["website builder"],exact:true};
afterEach(() => vi.unstubAllGlobals());

it("uses the historical metrics endpoint without a developer token and keeps zero distinct from missing", async () => {
  const mock = vi.fn().mockResolvedValueOnce(Response.json({access_token:"test"}))
    .mockResolvedValueOnce(Response.json({results:[
      {text:"website builder",keywordMetrics:{avgMonthlySearches:"0",competition:"HIGH"}},
      {text:"missing",keywordMetrics:{}},
    ]}));
  vi.stubGlobal("fetch",mock);
  const ideas = await research(keywordProvider(env)!,input);
  expect(mock.mock.calls[1][0]).toContain("/customers/1234567890:generateKeywordHistoricalMetrics");
  expect(mock.mock.calls[1][1].headers).not.toHaveProperty("developer-token");
  expect(ideas[0]).toMatchObject({avgMonthlySearches:0,organicDifficultyEstimate:null,competition:"HIGH"});
  expect(ideas[1].avgMonthlySearches).toBeNull();
});
it("requires explicit selection for paid requests and never silently switches", async () => {
  const credentials = {DATAFORSEO_LOGIN:"user",DATAFORSEO_PASSWORD:"pass"};
  expect(keywordProvider(credentials)).toBeNull();
  expect(keywordProvider({...env,SEO_KEYWORD_PROVIDER:"other"})).toBeNull();
  const options = {...credentials,SEO_KEYWORD_PROVIDER:"dataforseo"};
  const item = {keyword:"website builder", location_code:2840, language_code:"en",
    keyword_info:{search_volume:320},keyword_properties:{keyword_difficulty:45}};
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({status_code:20000,tasks:[
    {status_code:20000,result:[{items:[item,{...item,location_code:2356}]}]},
  ]})));
  const ideas = await research(keywordProvider(options)!,{...input,env:options});
  expect(ideas).toHaveLength(1);
  expect(ideas[0]).toMatchObject({provider:"dataforseo",avgMonthlySearches:320,organicDifficultyEstimate:45});
});
it("rejects unsupported markets before sending a request", async () => {
  const mock = vi.fn();
  await expect(research(keywordProvider(env,mock)!,{...input,country:""})).rejects.toThrow();
  expect(mock).not.toHaveBeenCalled();
});
it("binds encrypted grants to a single workspace and property", () => {
  const key = randomBytes(32);
  const stored = seal("private",key,"a:site.test");
  expect(open(stored,key,"a:site.test")).toBe("private");
  expect(() => open(stored,key,"b:site.test")).toThrow();
  expect(() => open(stored,key,"a:other.test")).toThrow();
  expect(() => open(stored,key,"oauth-state")).toThrow();
});
it("does not reuse Ads consent or accept a short encryption key",async () => {
  expect(consoleConfig({...env,GSC_ENCRYPTION_KEY:"short"})).toBeNull();
  vi.stubGlobal("fetch",vi.fn().mockResolvedValue(Response.json({access_token:"x",scope:"https://www.googleapis.com/auth/adwords"})));
  await expect(exchange({id:"test",secret:"s",key:randomBytes(32)},{})).rejects.toThrow("read access");
});
it("checks only the requested property and handles permission denial without leaking the token",async () => {
  const mock = vi.fn().mockResolvedValue(new Response("secret",{status:403}));
  const result = await checkPropertyAccess({accessToken:"secret",property:"sc-domain:site.test",today:"2026-12-18",fetchFn:mock});
  expect(result.ok).toBe(false);
  expect(mock.mock.calls[0][0]).toContain("sc-domain%3Asite.test");
  expect(result.message).not.toContain("secret");
});
it("accepts read-only authorization even for a site with no search traffic", async () => {
  vi.stubGlobal("fetch",vi.fn().mockResolvedValueOnce(Response.json({access_token:"test",scope:consoleScope})).mockResolvedValueOnce(Response.json({})));
  const auth = await exchange({id:"id",secret:"s",key:randomBytes(32)},{});
  expect(await fetchQueryDays({accessToken:auth.access_token,domain:"site.test",brandNames:[],from:"2026-11-01",to:"2026-11-30"})).toEqual([]);
});

it("drops broken title fragments without filtering measured Search Console queries", async () => {
  const {discover} = await import("@/lib/keywords/discover");
  const pages = ["a","b"].map(path => ({
    url:"https://shop.test/"+path,checks:[{}],pageSummary:{title:"Business profile vs. Website"},
    signals:{headings:["Before you build","Website isn’t showing up","How to create a business profile"]},
  }));
  const state = {organizationName:"Example",websiteDomain:"https://shop.test",keywords:[],siteCheck:{pages},
    analysis:{search:{queries:[{query:"before you build a shop",page:pages[0].url,position:3}]}}};
  const result = await discover(state as unknown as import("@/lib/types").WorkspaceState,"shop.test","",{});
  const phrases = result.items.map(k=>k.keyword);
  expect(phrases).toContain("before you build a shop");
  expect(phrases).toContain("how to create a business profile");
  expect(phrases).not.toContain("before you build");
  expect(phrases).not.toContain("website isn");
  expect(phrases).not.toContain("profile vs");
});

it("refreshes only matching keywords in the same market and keeps data on a miss", async () => {
  const {refreshKeywords} = await import("@/lib/seo/keywords");
  const record = {keyword:"Website Builder",market:"US",avgMonthlySearches:10} as import("@/lib/types").KeywordRecord;
  const idea = {keyword:"website builder",country:"US",language:"en",provider:"google_ads",avgMonthlySearches:20,competition:"HIGH"} as import("@/lib/engine/model").KeywordIdea;
  expect(refreshKeywords([record],[idea],"now")[0]).toMatchObject({avgMonthlySearches:20,organicDifficultyEstimate:null});
  for (const update of [{country:"IN"},{keyword:"other"},{avgMonthlySearches:null}]) {
    expect(refreshKeywords([record],[{...idea,...update}],"now")[0]).toBe(record);
  }
});
