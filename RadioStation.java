package com.dino.music.core.models;


import org.json.JSONObject;

/** Immutable public-radio result model. */
public final class RadioStation {
    public final String stationId;
    public final String name;
    public final String streamUrl;
    public final String country;
    public final String countryCode;
    public final String language;
    public final String tags;
    public final String favicon;
    public final int bitrate;
    public final String codec;

    public RadioStation(String stationId, String name, String streamUrl, String country,
                       String countryCode, String language, String tags, String favicon,
                       int bitrate, String codec) {
        this.stationId = stationId; this.name = name; this.streamUrl = streamUrl;
        this.country = country; this.countryCode = countryCode; this.language = language;
        this.tags = tags; this.favicon = favicon; this.bitrate = bitrate; this.codec = codec;
    }

    public static RadioStation fromJson(JSONObject json) {
        String resolved = json.optString("url_resolved");
        String stream = resolved.isEmpty() ? json.optString("url") : resolved;
        return new RadioStation(json.optString("stationuuid"), json.optString("name"),
            stream, json.optString("country"),
            json.optString("countrycode"), json.optString("language"), json.optString("tags"),
            json.optString("favicon"), json.optInt("bitrate"), json.optString("codec"));
    }

    public JSONObject toJson() {
        JSONObject out = new JSONObject();
        try {
            out.put("stationId", stationId); out.put("name", name); out.put("streamUrl", streamUrl);
            out.put("country", country); out.put("countryCode", countryCode); out.put("language", language);
            out.put("tags", tags); out.put("favicon", favicon); out.put("bitrate", bitrate); out.put("codec", codec);
        } catch (Exception ignored) { }
        return out;
    }
}
