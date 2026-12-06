package com.xolver.candyarcade;

import android.Manifest;
import android.content.pm.PackageManager;
import androidx.test.core.app.ActivityScenario;
import androidx.test.ext.junit.runners.AndroidJUnit4;
import org.junit.Test;
import org.junit.runner.RunWith;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicReference;
import static org.junit.Assert.*;

@RunWith(AndroidJUnit4.class)
public class OfflineLaunchTest {
    private String eval(ActivityScenario<MainActivity> scenario, String js) throws Exception {
        AtomicReference<String> value = new AtomicReference<>();
        CountDownLatch done = new CountDownLatch(1);
        scenario.onActivity(activity -> {
            if (activity.testWebView() == null) { done.countDown(); return; }
            activity.testWebView().evaluateJavascript(js, result -> { value.set(result); done.countDown(); });
        });
        assertTrue("JavaScript callback timed out", done.await(8, TimeUnit.SECONDS));
        return value.get();
    }
    private void awaitTrue(ActivityScenario<MainActivity> scenario, String condition, String label) throws Exception {
        long deadline = System.nanoTime() + TimeUnit.SECONDS.toNanos(15);
        do {
            if ("true".equals(eval(scenario, condition))) return;
            Thread.sleep(150);
        } while (System.nanoTime() < deadline);
        fail(label);
    }
    @Test public void everyBundledGameLaunchesStartsPaintsAndPauses() throws Exception {
        try (ActivityScenario<MainActivity> scenario = ActivityScenario.launch(MainActivity.class)) {
            List<String> ids = new ArrayList<>();
            scenario.onActivity(activity -> {
                assertEquals(PackageManager.PERMISSION_DENIED, activity.checkSelfPermission(Manifest.permission.INTERNET));
                ids.addAll(activity.testGameIds());
            });
            assertEquals(100, ids.size());
            for (String id : ids) {
                scenario.onActivity(activity -> activity.testLaunch(id));
                boolean legacy = id.equals("candy-drop");
                String ready = legacy
                    ? "Boolean(document.readyState === 'complete' && typeof startGame === 'function' && document.getElementById('game'))"
                    : "Boolean(document.readyState === 'complete' && window.__arcade && window.__arcade.state().phase === 'menu')";
                awaitTrue(scenario, ready, id + ": did not load local game");
                String start = legacy ? "startGame(); true" : "document.querySelector('#overlay-panel .button.primary').click(); true";
                assertEquals(id + ": start", "true", eval(scenario, start));
                String playing = legacy ? "Boolean(!document.getElementById('legacy-pause').disabled)" : "window.__arcade.state().phase === 'playing'";
                awaitTrue(scenario, playing, id + ": did not start");
                if (!legacy) eval(scenario, "window.__arcade.step(0.15); true");
                awaitTrue(scenario, "Boolean((()=>{const c=document.getElementById('game');return c && c.width>0 && c.height>0 && c.getContext('2d').getImageData(Math.floor(c.width/2),Math.floor(c.height/2),1,1).data[3]>0;})())", id + ": canvas not painted");
                eval(scenario, "window.dispatchEvent(new Event('blur')); true");
                String paused = legacy ? "document.getElementById('legacy-pause').getAttribute('aria-label')==='Resume game'" : "window.__arcade.state().phase==='paused'";
                awaitTrue(scenario, paused, id + ": did not pause");
                android.util.Log.i("ArcadeOfflineQA", id + ": loaded, started, painted, paused");
            }
        }
    }
}
