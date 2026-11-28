package com.dino.music.core.api;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;

/** Small credential-free HTTP client for public Dino Music endpoints. */
public final class DinoApiClient {
    private final int connectTimeoutMs;
    private final int readTimeoutMs;

    public DinoApiClient() { this(10000, 15000); }
    public DinoApiClient(int connectTimeoutMs, int readTimeoutMs) {
        this.connectTimeoutMs = Math.max(1000, connectTimeoutMs);
        this.readTimeoutMs = Math.max(1000, readTimeoutMs);
    }

    public JSONArray getArray(String urlString) throws Exception {
        HttpURLConnection connection = open(urlString);
        try {
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
            String body = readBody(stream);
            if (status < 200 || status >= 300) throw new Exception("HTTP " + status + " al consultar servicio.");
            return new JSONArray(body);
        } finally { connection.disconnect(); }
    }

    public JSONObject getObject(String urlString) throws Exception {
        HttpURLConnection connection = open(urlString);
        try {
            int status = connection.getResponseCode();
            InputStream stream = status >= 200 && status < 300 ? connection.getInputStream() : connection.getErrorStream();
            String body = readBody(stream);
            if (status < 200 || status >= 300) throw new Exception("HTTP " + status + " al consultar servicio.");
            return new JSONObject(body);
        } finally { connection.disconnect(); }
    }


    private HttpURLConnection open(String urlString) throws Exception {
        URL url = new URL(urlString);
        if (!"https".equalsIgnoreCase(url.getProtocol())) throw new Exception("Solo se permite HTTPS.");
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setRequestMethod("GET");
        connection.setConnectTimeout(connectTimeoutMs);
        connection.setReadTimeout(readTimeoutMs);
        connection.setRequestProperty("Accept", "application/json");
        connection.setRequestProperty("User-Agent", "DinoMusic-Android/1.0");
        return connection;
    }

    private String readBody(InputStream input) throws Exception {
        if (input == null) return "";
        try (BufferedReader reader = new BufferedReader(new InputStreamReader(input, StandardCharsets.UTF_8))) {
            StringBuilder result = new StringBuilder();
            String line;
            while ((line = reader.readLine()) != null) result.append(line);
            return result.toString();
        }
    }
}
