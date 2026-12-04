export default {
  async fetch(request) {
    const url = new URL(request.url);
    const sym = url.searchParams.get("symbol") || "RELIANCE.NS";
    const interval = url.searchParams.get("interval") || "15m";
    const res = await fetch(`https://query1.finance.yahoo.com/v8/finance/chart/${sym}?interval=${interval}&range=5d`);
    return new Response(await res.text(), {
      headers: { "Content-Type": "application/json", "Access-Control-Allow-Origin": "*" }
    });
  }
};
