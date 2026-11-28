package com.dino.music.core.radio;

import com.dino.music.core.models.RadioStation;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.JSObject;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Capacitor bridge for public-radio lookup; network calls run off the UI thread. */
@CapacitorPlugin(name = "DinoRadio")
public class DinoRadioPlugin extends Plugin {
    private final ExecutorService executor = Executors.newSingleThreadExecutor();

    @Override
    protected void handleOnDestroy() {
        executor.shutdownNow();
        super.handleOnDestroy();
    }

    @PluginMethod
    public void searchStations(PluginCall call) {
        String query = call.getString("query", "");
        int limit = call.getInt("limit", 25);
        executor.execute(() -> {
            try {
                List<RadioStation> found = new RadioBrowserApi().search(query, limit);
                JSObject result = new JSObject();
                com.getcapacitor.JSArray rows = new com.getcapacitor.JSArray();
                for (RadioStation station : found) rows.put(station.toJson());
                result.put("stations", rows);
                call.resolve(result);
            } catch (Exception error) {
                call.reject("No se pudieron buscar emisoras.", error);
            }
        });
    }
}
