package com.xolver.candyarcade;

import android.app.Activity;
import android.app.AlertDialog;
import android.content.Context;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.text.Editable;
import android.text.TextWatcher;
import android.view.Gravity;
import android.view.View;
import android.view.ViewGroup;
import android.view.WindowInsets;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceError;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.BaseAdapter;
import android.widget.Button;
import android.widget.EditText;
import android.widget.FrameLayout;
import android.widget.HorizontalScrollView;
import android.widget.LinearLayout;
import android.widget.ListView;
import android.widget.TextView;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import org.json.JSONArray;
import org.json.JSONObject;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.text.SimpleDateFormat;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Date;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.TimeZone;

/** Native discovery and navigation; game simulation stays in the existing Canvas engines. */
public final class MainActivity extends Activity {
    private static final int BG = 0xff14121b, CARD = 0xff252230, TEXT = 0xfffaf6ff;
    private static final int MUTED = 0xffc7c0d4, ACCENT = 0xffff9ccb;
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST + "/arcade/";
    private final List<Game> games = new ArrayList<>();
    private final Set<String> assets = new HashSet<>(), documents = new HashSet<>();
    private final List<Game> filtered = new ArrayList<>();
    private FrameLayout root;
    private LinearLayout gameLayout;
    private WebView web;
    private View customView;
    private WebChromeClient.CustomViewCallback customCallback;
    private GameAdapter adapter;
    private TextView gameCount, gameTitle;
    private String group = "All", search = "";
    private boolean exiting;
    private WebViewAssetLoader assetLoader;

    private static final class Game {
        final String id, title, group, category, hook, duration, entry;
        final int color;
        Game(JSONObject g) throws Exception {
            id = g.getString("id"); title = g.getString("title"); group = g.getString("group");
            category = g.getString("category"); hook = g.getString("hook");
            duration = g.getString("duration"); entry = g.getString("entry");
            color = Color.parseColor(g.getString("color"));
        }
    }

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        root = new FrameLayout(this);
        root.setBackgroundColor(BG);
        setContentView(root);
        if (Build.VERSION.SDK_INT >= 30) {
            getWindow().setDecorFitsSystemWindows(false);
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                android.graphics.Insets ime = insets.getInsets(WindowInsets.Type.ime());
                v.setPadding(bars.left, bars.top, bars.right, Math.max(bars.bottom, ime.bottom));
                return insets;
            });
            root.requestApplyInsets();
        }
        try {
            loadCatalog();
            assetLoader = new WebViewAssetLoader.Builder()
                .addPathHandler("/arcade/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();
            showHome();
        } catch (Exception e) {
            TextView error = text("The installed game collection could not be loaded. Please reinstall Candy Arcade.", 18, TEXT, false);
            error.setPadding(dp(24), dp(24), dp(24), dp(24));
            root.addView(error);
            android.util.Log.e("CandyArcade", "Invalid packaged catalogue", e);
        }
    }

    private void loadCatalog() throws Exception {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try (InputStream in = getAssets().open("catalog.json")) {
            byte[] buffer = new byte[8192]; int n;
            while ((n = in.read(buffer)) != -1) out.write(buffer, 0, n);
        }
        JSONObject manifest = new JSONObject(new String(out.toByteArray(), StandardCharsets.UTF_8));
        JSONArray entries = manifest.getJSONArray("games"), files = manifest.getJSONArray("files");
        Set<String> ids = new HashSet<>();
        for (int i = 0; i < entries.length(); i++) {
            Game game = new Game(entries.getJSONObject(i));
            if (!ids.add(game.id)) throw new IllegalStateException("Duplicate game");
            games.add(game); documents.add(game.entry);
        }
        if (games.size() != 100 || !ids.contains("candy-drop")) throw new IllegalStateException("Incomplete catalogue");
        for (int i = 0; i < files.length(); i++) assets.add(files.getJSONObject(i).getString("path"));
        documents.add("arcade.html");
        if (!assets.containsAll(documents)) throw new IllegalStateException("Missing entry");
    }

    private int dp(int n) { return Math.round(n * getResources().getDisplayMetrics().density); }
    private GradientDrawable background(int color, int radius) {
        GradientDrawable d = new GradientDrawable(); d.setColor(color); d.setCornerRadius(dp(radius)); return d;
    }
    private TextView text(String value, int sp, int color, boolean bold) {
        TextView v = new TextView(this); v.setText(value); v.setTextSize(sp); v.setTextColor(color);
        if (bold) v.setTypeface(Typeface.DEFAULT, Typeface.BOLD);
        return v;
    }
    private Button button(String title, boolean primary) {
        Button b = new Button(this); b.setText(title); b.setAllCaps(false);
        b.setTextColor(primary ? BG : TEXT); b.setBackground(background(primary ? ACCENT : CARD, 12));
        b.setMinHeight(dp(48)); b.setPadding(dp(12), dp(6), dp(12), dp(6));
        return b;
    }
    private LinearLayout column() {
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.VERTICAL); return l;
    }
    private LinearLayout row() {
        LinearLayout l = new LinearLayout(this); l.setOrientation(LinearLayout.HORIZONTAL); l.setGravity(Gravity.CENTER_VERTICAL); return l;
    }
    private void gap(LinearLayout l, int size) {
        View v = new View(this); l.addView(v, new LinearLayout.LayoutParams(1, dp(size)));
    }

    private Game find(String id) { for (Game game : games) if (game.id.equals(id)) return game; return null; }
    private Game daily() {
        List<Game> eligible = new ArrayList<>();
        for (Game g : games) if (!g.id.equals("candy-drop")) eligible.add(g);
        SimpleDateFormat f = new SimpleDateFormat("yyyy-MM-dd", Locale.US);
        f.setTimeZone(TimeZone.getTimeZone("UTC"));
        String day = f.format(new Date());
        int hash = 0x811c9dc5;
        for (int i = 0; i < day.length(); i++) hash = (hash ^ day.charAt(i)) * 16777619;
        return eligible.get((int)((hash & 0xffffffffL) % eligible.size()));
    }

    private void showHome() {
        destroyWeb();
        root.removeAllViews();
        LinearLayout home = column(); home.setPadding(dp(16), dp(10), dp(16), dp(8));
        root.addView(home, new FrameLayout.LayoutParams(-1, -1));
        LinearLayout heading = row();
        LinearLayout label = column();
        label.addView(text("CANDY ARCADE", 25, TEXT, true));
        label.addView(text("100 games • All offline", 13, MUTED, false));
        heading.addView(label, new LinearLayout.LayoutParams(0, -2, 1));
        Button progress = button("Progress", false); heading.addView(progress, new LinearLayout.LayoutParams(-2, dp(48)));
        progress.setOnClickListener(v -> openPage("arcade.html#progress", "Your progress"));
        home.addView(heading); gap(home, 12);

        Game pick = daily();
        Button today = button("Daily challenge  ·  " + pick.title, true);
        today.setOnClickListener(v -> openGame(daily(), true, false));
        home.addView(today, new LinearLayout.LayoutParams(-1, -2)); gap(home, 6);
        Game last = find(getPreferences(Context.MODE_PRIVATE).getString("lastLaunch", ""));
        if (last != null) {
            Button recent = button("Play again  ·  " + last.title, false);
            recent.setOnClickListener(v -> openGame(last, false, false));
            home.addView(recent, new LinearLayout.LayoutParams(-1, -2)); gap(home, 8);
        }

        EditText field = new EditText(this); field.setSingleLine(true); field.setTextColor(TEXT);
        field.setHintTextColor(MUTED); field.setHint("Search 100 games"); field.setContentDescription("Search games");
        field.setTextSize(16); field.setPadding(dp(14), dp(10), dp(14), dp(10)); field.setBackground(background(CARD, 12));
        field.setText(search);
        home.addView(field, new LinearLayout.LayoutParams(-1, dp(48))); gap(home, 8);

        HorizontalScrollView scroller = new HorizontalScrollView(this);
        scroller.setHorizontalScrollBarEnabled(false);
        LinearLayout filters = row(); scroller.addView(filters);
        String[] categories = {"All", "Action", "Racing", "Sports", "Strategy", "Puzzle", "Tabletop", "Timing", "Original"};
        for (String category : categories) {
            Button chip = button(category, category.equals(group));
            chip.setSelected(category.equals(group));
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-2, dp(48)); p.rightMargin = dp(6);
            filters.addView(chip, p);
            chip.setOnClickListener(v -> {
                group = category;
                for (int i = 0; i < filters.getChildCount(); i++) {
                    Button item = (Button) filters.getChildAt(i);
                    boolean selected = item == chip;
                    item.setSelected(selected); item.setTextColor(selected ? BG : TEXT);
                    item.setBackground(background(selected ? ACCENT : CARD, 12));
                }
                updateFilter();
            });
        }
        home.addView(scroller); gap(home, 7);
        gameCount = text("", 14, MUTED, false); home.addView(gameCount);
        ListView list = new ListView(this); list.setDivider(null); list.setDividerHeight(dp(7));
        list.setClipToPadding(false); list.setPadding(0, dp(6), 0, dp(6));
        adapter = new GameAdapter(); list.setAdapter(adapter);
        list.setOnItemClickListener((parent, view, pos, id) -> openGame(adapter.getItem(pos), false, false));
        home.addView(list, new LinearLayout.LayoutParams(-1, 0, 1));
        TextView credit = text("Powered by Xolver", 12, MUTED, false); credit.setGravity(Gravity.CENTER);
        home.addView(credit);
        field.addTextChangedListener(new TextWatcher() {
            @Override public void beforeTextChanged(CharSequence s, int start, int count, int after) {}
            @Override public void onTextChanged(CharSequence s, int start, int before, int count) { search = s.toString(); updateFilter(); }
            @Override public void afterTextChanged(Editable e) {}
        });
        home.setFocusableInTouchMode(true); home.requestFocus();
        updateFilter();
    }
    private void updateFilter() {
        filtered.clear();
        String q = search.trim().toLowerCase(Locale.ROOT);
        for (Game game : games) {
            if (!group.equals("All") && !group.equals(game.group)) continue;
            if ((game.title + " " + game.category + " " + game.hook).toLowerCase(Locale.ROOT).contains(q)) filtered.add(game);
        }
        gameCount.setText(filtered.size() + (filtered.size() == 1 ? " game" : " games"));
        adapter.notifyDataSetChanged();
    }
    private final class GameAdapter extends BaseAdapter {
        @Override public int getCount() { return filtered.size(); }
        @Override public Game getItem(int p) { return filtered.get(p); }
        @Override public long getItemId(int p) { return p; }
        @Override public View getView(int pos, View convert, ViewGroup parent) {
            Game g = getItem(pos);
            LinearLayout line;
            TextView tile, name, desc, meta;
            if (convert == null) {
                line = row(); line.setPadding(dp(12), dp(11), dp(12), dp(11)); line.setBackground(background(CARD, 16));
                tile = text("", 23, BG, true); tile.setGravity(Gravity.CENTER);
                line.addView(tile, new LinearLayout.LayoutParams(dp(52), dp(52)));
                LinearLayout copy = column(); LinearLayout.LayoutParams params = new LinearLayout.LayoutParams(0, -2, 1); params.leftMargin = dp(12);
                name = text("", 17, TEXT, true); desc = text("", 13, MUTED, false); meta = text("", 12, MUTED, false);
                copy.addView(name); copy.addView(desc); copy.addView(meta); line.addView(copy, params);
                TextView arrow = text("›", 27, TEXT, false); line.addView(arrow, new LinearLayout.LayoutParams(dp(24), -2));
                line.setTag(new TextView[]{tile, name, desc, meta});
            } else line = (LinearLayout) convert;
            TextView[] views = (TextView[]) line.getTag();
            views[0].setText(g.title.substring(0, 1)); views[0].setBackground(background(g.color, 13));
            views[1].setText(g.title); views[2].setText(g.hook); views[3].setText(g.category + "  ·  " + g.duration);
            return line;
        }
    }

    private void openGame(Game game, boolean daily, boolean test) {
        if (game == null) return;
        getPreferences(Context.MODE_PRIVATE).edit().putString("lastLaunch", game.id).apply();
        String query = daily ? "?mode=daily" : "";
        if (test) query += (query.isEmpty() ? "?" : "&") + "test=1";
        openPage(game.entry + query, game.title);
    }
    private boolean local(Uri uri) {
        return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost()) && uri.getPort() == -1 && uri.getUserInfo() == null
            && uri.getPath() != null && uri.getPath().startsWith("/arcade/");
    }
    private String assetPath(Uri uri) { return local(uri) ? uri.getPath().substring("/arcade/".length()) : ""; }
    private WebResourceResponse blocked() {
        return new WebResourceResponse("text/plain", "UTF-8", 403, "Forbidden",
            Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
    }
    private boolean interceptNavigation(Uri uri) {
        String path = assetPath(uri);
        if (!documents.contains(path)) return true;
        if (!BuildConfig.DEBUG && uri.getQueryParameter("test") != null) return true;
        if ("arcade.html".equals(path) && !"progress".equals(uri.getFragment())) {
            root.post(this::confirmLeave); return true;
        }
        return false;
    }
    private void openPage(String page, String title) {
        destroyWeb();
        root.removeAllViews();
        gameLayout = column();
        LinearLayout toolbar = row(); toolbar.setPadding(dp(10), dp(5), dp(10), dp(5));
        Button back = button("‹ Arcade", false); back.setOnClickListener(v -> confirmLeave());
        toolbar.addView(back, new LinearLayout.LayoutParams(-2, dp(48)));
        gameTitle = text(title, 18, TEXT, true); gameTitle.setGravity(Gravity.CENTER);
        toolbar.addView(gameTitle, new LinearLayout.LayoutParams(0, -2, 1));
        gameLayout.addView(toolbar);
        root.addView(gameLayout, new FrameLayout.LayoutParams(-1, -1));
        try { web = new WebView(this); }
        catch (RuntimeException e) {
            showHome();
            new AlertDialog.Builder(this).setTitle("Game engine unavailable")
                .setMessage("An up-to-date Android System WebView is required.").setPositiveButton("OK", null).show();
            return;
        }
        web.setBackgroundColor(BG);
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setJavaScriptCanOpenWindowsAutomatically(false); settings.setSupportMultipleWindows(false);
        settings.setMediaPlaybackRequiresUserGesture(true);
        WebView.setWebContentsDebuggingEnabled(BuildConfig.DEBUG);
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (!"GET".equals(request.getMethod()) || !assets.contains(assetPath(uri))) return blocked();
                WebResourceResponse result = assetLoader.shouldInterceptRequest(uri);
                return result != null ? result : blocked();
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !request.isForMainFrame() || interceptNavigation(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) { return interceptNavigation(Uri.parse(url)); }
            @Override public void onPageFinished(WebView view, String url) {
                if (view != web) return;
                String path = assetPath(Uri.parse(url));
                for (Game game : games) if (game.entry.equals(path)) {
                    gameTitle.setText(game.title);
                    getPreferences(Context.MODE_PRIVATE).edit().putString("lastLaunch", game.id).apply(); break;
                }
            }
            @Override public void onReceivedError(WebView view, WebResourceRequest request, WebResourceError error) {
                if (view == web && request.isForMainFrame()) Toast.makeText(MainActivity.this, "Could not load this game. Return to the arcade and retry.", Toast.LENGTH_LONG).show();
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                if (view == web) {
                    hideFullscreen(); gameLayout.removeView(view); web = null; view.destroy();
                    showHome();
                    Toast.makeText(MainActivity.this, "Game engine restarted.", Toast.LENGTH_LONG).show();
                } else view.destroy();
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public void onShowCustomView(View view, CustomViewCallback callback) {
                if (customView != null) { callback.onCustomViewHidden(); return; }
                customView = view; customCallback = callback;
                root.removeAllViews(); root.addView(view, new FrameLayout.LayoutParams(-1, -1));
            }
            @Override public void onHideCustomView() { hideFullscreen(); }
        });
        gameLayout.addView(web, new LinearLayout.LayoutParams(-1, 0, 1));
        web.loadUrl(ORIGIN + page);
    }
    private void hideFullscreen() {
        if (customView == null) return;
        root.removeAllViews(); customView = null;
        WebChromeClient.CustomViewCallback callback = customCallback; customCallback = null;
        if (gameLayout != null) root.addView(gameLayout, new FrameLayout.LayoutParams(-1, -1));
        if (callback != null) callback.onCustomViewHidden();
    }
    private void confirmLeave() {
        if (web == null || exiting || isFinishing()) return;
        if (customView != null) { hideFullscreen(); return; }
        if ("arcade.html".equals(assetPath(Uri.parse(web.getUrl() == null ? "" : web.getUrl())))) { showHome(); return; }
        pauseGame();
        exiting = true;
        AlertDialog dialog = new AlertDialog.Builder(this).setTitle("Return to arcade?")
            .setMessage("Your recorded scores are kept. The current run will end.")
            .setNegativeButton("Stay", null).setPositiveButton("Leave", (d, w) -> showHome()).create();
        dialog.setOnDismissListener(d -> exiting = false); dialog.show();
    }
    private void pauseGame() {
        if (web != null) web.evaluateJavascript("window.dispatchEvent(new Event('blur'));", null);
    }
    private void destroyWeb() {
        hideFullscreen();
        WebView old = web; web = null;
        if (old != null) {
            ViewGroup parent = (ViewGroup) old.getParent(); if (parent != null) parent.removeView(old);
            old.stopLoading(); old.destroy();
        }
        gameLayout = null;
    }
    @Override public void onBackPressed() {
        if (web != null) confirmLeave(); else super.onBackPressed();
    }
    @Override protected void onPause() {
        pauseGame();
        if (web != null) { web.onPause(); web.pauseTimers(); }
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();
        if (web != null) { web.resumeTimers(); web.onResume(); pauseGame(); }
    }
    @Override protected void onDestroy() { destroyWeb(); super.onDestroy(); }

    // Instrumentation-only entry points. No external intent or JavaScript bridge.
    List<String> testGameIds() {
        List<String> result = new ArrayList<>(); for (Game g : games) result.add(g.id); return result;
    }
    void testLaunch(String id) {
        if (!BuildConfig.DEBUG) throw new IllegalStateException("Debug only");
        openGame(find(id), false, true);
    }
    WebView testWebView() { return web; }
}
