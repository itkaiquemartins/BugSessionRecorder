interface NavigatorUAData {
  platform: string;
  brands: Array<{ brand: string; version: string }>;
}

export const SessionInfoService = {
  detectBrowser(): { browser: string; browserVersion: string } {
    const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
    if (uaData?.brands?.length) {
      const brand = uaData.brands.find((b) => !/not.*a.*brand/i.test(b.brand)) ?? uaData.brands[0];
      return { browser: brand.brand, browserVersion: brand.version };
    }
    const match = navigator.userAgent.match(/(Chrome|Edg|Firefox)\/([\d.]+)/);
    return match ? { browser: match[1], browserVersion: match[2] } : { browser: "unknown", browserVersion: "0" };
  },

  detectOS(): string {
    const uaData = (navigator as Navigator & { userAgentData?: NavigatorUAData }).userAgentData;
    if (uaData?.platform) return uaData.platform;
    const ua = navigator.userAgent;
    if (ua.includes("Windows")) return "Windows";
    if (ua.includes("Mac OS")) return "macOS";
    if (ua.includes("Linux")) return "Linux";
    if (ua.includes("Android")) return "Android";
    return "unknown";
  },
};
