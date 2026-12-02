const officeApiUrl = ["localhost", "127.0.0.1", ""].includes(location.hostname)
    ? "http://localhost:5000/api"
    : new URL("/api", location.origin).href;
