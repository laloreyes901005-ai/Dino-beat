package com.dino.music;


import android.os.Bundle;
import com.getcapacitor.BridgeActivity;
import com.dino.music.core.radio.DinoRadioPlugin;

public class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(DinoRadioPlugin.class);
        super.onCreate(savedInstanceState);
    }
}
