package com.dino.music.core.radio;


import com.dino.music.core.api.DinoApiClient;
import com.dino.music.core.models.RadioStation;
import org.json.JSONArray;
import org.json.JSONObject;
import java.net.URLEncoder;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

/** Client for Radio Browser's public, token-free search API. */
public final class RadioBrowserApi {
    private static final String BASE = "https://de1.api.radio-browser.info";
    private final DinoApiClient client;
    public RadioBrowserApi() { this(new DinoApiClient()); }
    public RadioBrowserApi(DinoApiClient client) { this.client = client; }

    public List<RadioStation> search(String query, int limit) throws Exception {
        String safeQuery = query == null ? "" : query.trim();
        if (safeQuery.length() > 100) safeQuery = safeQuery.substring(0, 100);
        int safeLimit = Math.max(1, Math.min(limit, 50));
        String encoded = URLEncoder.encode(safeQuery, StandardCharsets.UTF_8.name());
        String endpoint = BASE + "/json/stations/search?name=" + encoded + "&limit=" + safeLimit + "&hidebroken=true";
        JSONArray rows = client.getArray(endpoint);
        List<RadioStation> stations = new ArrayList<>();
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            RadioStation station = RadioStation.fromJson(row);
            if (station.streamUrl != null && station.streamUrl.startsWith("https://")) stations.add(station);
        }
        return stations;
    }

    public List<RadioStation> searchByCountry(String country, int limit) throws Exception {
        String safe = country == null ? "" : country.trim();
        if (safe.length() > 80) safe = safe.substring(0, 80);
        String encoded = URLEncoder.encode(safe, StandardCharsets.UTF_8.name());
        int safeLimit = Math.max(1, Math.min(limit, 50));
        JSONArray rows = client.getArray(BASE + "/json/stations/bycountry/" + encoded + "?limit=" + safeLimit + "&hidebroken=true");
        List<RadioStation> stations = new ArrayList<>();
        for (int i = 0; i < rows.length(); i++) {
            JSONObject row = rows.optJSONObject(i);
            if (row == null) continue;
            RadioStation station = RadioStation.fromJson(row);
            if (station.streamUrl != null && station.streamUrl.startsWith("https://")) stations.add(station);
        }
        return stations;
    }
}
