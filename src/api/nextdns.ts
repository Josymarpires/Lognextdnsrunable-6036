// NextDNS API client
export interface NextDNSLog {
  timestamp: string;
  domain: string;
  root: string;
  tracker?: string;
  encrypted: boolean;
  protocol: string;
  clientIp?: string;
  // NextDNS: "default" = allowed, "blocked" = blocked, "relayed" = allowed
  status: "default" | "blocked" | "relayed" | "allowed";
  reasons?: Array<{ id: string; name: string }>;
  device?: {
    id: string;
    name: string;
    model?: string;
    localIp?: string;
  };
  dnssec?: boolean;
  type?: string;
}

export interface NextDNSLogsResponse {
  data: NextDNSLog[];
  meta?: {
    pagination?: {
      cursor?: string;
    };
  };
}

export class NextDNSClient {
  private apiKey: string;
  private profileId: string;
  private baseUrl = "https://api.nextdns.io";

  constructor(apiKey: string, profileId: string) {
    this.apiKey = apiKey;
    this.profileId = profileId;
  }

  private headers() {
    return {
      "X-Api-Key": this.apiKey,
      "Content-Type": "application/json",
    };
  }

  async getLogs(params?: {
    from?: string;
    to?: string;
    cursor?: string;
    limit?: number;
  }): Promise<NextDNSLogsResponse> {
    const url = new URL(`${this.baseUrl}/profiles/${this.profileId}/logs`);
    if (params?.from) url.searchParams.set("from", params.from);
    if (params?.to) url.searchParams.set("to", params.to);
    if (params?.cursor) url.searchParams.set("cursor", params.cursor);
    // NextDNS requires limit >= 10
    url.searchParams.set("limit", String(Math.max(params?.limit || 100, 10)));

    const res = await fetch(url.toString(), { headers: this.headers() });
    if (!res.ok) {
      throw new Error(`NextDNS API error: ${res.status} ${await res.text()}`);
    }
    return res.json();
  }

  async getStatusAnalytics(params?: { from?: string; to?: string }) {
    const url = new URL(`${this.baseUrl}/profiles/${this.profileId}/analytics/status`);
    if (params?.from) url.searchParams.set("from", params.from);
    if (params?.to) url.searchParams.set("to", params.to);
    const res = await fetch(url.toString(), { headers: this.headers() });
    if (!res.ok) return null;
    return res.json();
  }

  async getTopDomains(params?: { from?: string; to?: string; limit?: number; status?: string }) {
    const url = new URL(`${this.baseUrl}/profiles/${this.profileId}/analytics/domains`);
    if (params?.from) url.searchParams.set("from", params.from);
    if (params?.to) url.searchParams.set("to", params.to);
    if (params?.limit) url.searchParams.set("limit", String(params.limit));
    if (params?.status) url.searchParams.set("status", params.status);
    const res = await fetch(url.toString(), { headers: this.headers() });
    if (!res.ok) return null;
    return res.json();
  }

  async getDevicesAnalytics(params?: { from?: string; to?: string }) {
    const url = new URL(`${this.baseUrl}/profiles/${this.profileId}/analytics/devices`);
    if (params?.from) url.searchParams.set("from", params.from);
    if (params?.to) url.searchParams.set("to", params.to);
    const res = await fetch(url.toString(), { headers: this.headers() });
    if (!res.ok) return null;
    return res.json();
  }

  async getQueriesTimeline(params?: { from?: string; to?: string }) {
    const url = new URL(`${this.baseUrl}/profiles/${this.profileId}/analytics/queries`);
    if (params?.from) url.searchParams.set("from", params.from);
    if (params?.to) url.searchParams.set("to", params.to);
    const res = await fetch(url.toString(), { headers: this.headers() });
    if (!res.ok) return null;
    return res.json();
  }
}
