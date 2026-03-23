export async function fetchJson(url, opts = {}) {
    const res = await fetch(url, opts);
    console.log(`[fetchJson] ${opts.method || "GET"} ${url} -> ${res.status} ${res.statusText}`);

    const text = await res.text();
    if (!text) throw new Error(`Empty response body (status ${res.status})`);

    const ct = res.headers.get('content-type') || '';
    if (!ct.includes('application/json')) {
        throw new Error(`Expected JSON but got "${ct}". Body: ${text}`);
    }

    try {
        const data = JSON.parse(text);
        if (!res.ok) {
            throw new Error(data?.error || data?.message || `HTTP ${res.status}`);
        }
        return data;
    } catch (err) {
        throw new Error(`Failed to parse JSON. Raw body: ${text}\nParse error: ${err.message}`);
    }
}
