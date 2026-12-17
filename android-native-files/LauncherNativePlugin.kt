package com.win10x.launcher.plugins

import android.app.ActivityOptions
import android.app.UiModeManager
import android.app.role.RoleManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.content.pm.PackageManager
import android.content.pm.ResolveInfo
import android.content.res.Configuration
import android.graphics.Bitmap
import android.graphics.Canvas
import android.graphics.Rect
import android.graphics.drawable.BitmapDrawable
import android.graphics.drawable.Drawable
import android.media.AudioManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import android.util.Base64
import androidx.activity.result.ActivityResult
import androidx.appcompat.app.AppCompatDelegate
import com.getcapacitor.JSArray
import com.getcapacitor.JSObject
import com.getcapacitor.Plugin
import com.getcapacitor.PluginCall
import com.getcapacitor.PluginMethod
import com.getcapacitor.annotation.ActivityCallback
import com.getcapacitor.annotation.CapacitorPlugin
import com.win10x.launcher.MainActivity
import java.io.ByteArrayOutputStream

@CapacitorPlugin(name = "LauncherNative")
class LauncherNativePlugin : Plugin() {

    private var screenOffReceiver: BroadcastReceiver? = null
    private var packageChangeReceiver: BroadcastReceiver? = null

    override fun load() {
        super.load()
        registerScreenOffReceiver()
        registerPackageChangeReceiver()
    }

    override fun handleOnDestroy() {
        unregisterScreenOffReceiver()
        unregisterPackageChangeReceiver()
        super.handleOnDestroy()
    }

    private fun registerScreenOffReceiver() {
        if (screenOffReceiver != null) return

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(context: Context?, intent: Intent?) {
                if (intent?.action == Intent.ACTION_SCREEN_OFF) {
                    val payload = JSObject().apply {
                        put("timestamp", System.currentTimeMillis())
                    }
                    notifyListeners("screenOff", payload)

                    activity?.runOnUiThread {
                        bridge?.eval("window.triggerLockScreen && window.triggerLockScreen();", null)
                    }
                }
            }
        }

        val filter = IntentFilter(Intent.ACTION_SCREEN_OFF)
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
        } else {
            context.registerReceiver(receiver, filter)
        }
        screenOffReceiver = receiver
    }

    private fun unregisterScreenOffReceiver() {
        screenOffReceiver?.let {
            try {
                context.unregisterReceiver(it)
            } catch (_: IllegalArgumentException) {
                // Ресивер уже відписано
            }
        }
        screenOffReceiver = null
    }

    private fun registerPackageChangeReceiver() {
        if (packageChangeReceiver != null) return

        val receiver = object : BroadcastReceiver() {
            override fun onReceive(ctx: Context?, intent: Intent?) {
                val action = intent?.action ?: return
                val packageName = intent.data?.schemeSpecificPart ?: ""
                val replacing = intent.getBooleanExtra(Intent.EXTRA_REPLACING, false)

                if (action == Intent.ACTION_PACKAGE_REMOVED && replacing) {
                    return
                }

                val eventType = when (action) {
                    Intent.ACTION_PACKAGE_ADDED -> if (replacing) "replaced" else "added"
                    Intent.ACTION_PACKAGE_REPLACED -> "replaced"
                    Intent.ACTION_PACKAGE_REMOVED -> "removed"
                    else -> "changed"
                }

                val apps = collectInstalledApps()
                val payload = JSObject().apply {
                    put("eventType", eventType)
                    put("packageName", packageName)
                    put("replacing", replacing)
                    put("apps", apps)
                    put("timestamp", System.currentTimeMillis())
                }

                notifyListeners("packagesChanged", payload)

                activity?.runOnUiThread {
                    val safePkg = jsonQuote(packageName)
                    bridge?.eval(
                        "window.dispatchEvent(new CustomEvent('launcherPackagesChanged', { detail: { eventType: '$eventType', packageName: $safePkg, replacing: $replacing } }));",
                        null
                    )
                }
            }
        }

        val filter = IntentFilter().apply {
            addAction(Intent.ACTION_PACKAGE_ADDED)
            addAction(Intent.ACTION_PACKAGE_REMOVED)
            addAction(Intent.ACTION_PACKAGE_REPLACED)
            addDataScheme("package")
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            context.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
        } else {
            context.registerReceiver(receiver, filter)
        }
        packageChangeReceiver = receiver
    }

    private fun unregisterPackageChangeReceiver() {
        packageChangeReceiver?.let {
            try {
                context.unregisterReceiver(it)
            } catch (_: IllegalArgumentException) {
                // Ресивер уже відписано
            }
        }
        packageChangeReceiver = null
    }

    private fun jsonQuote(value: String): String {
        return org.json.JSONObject.quote(value)
    }

    private fun canWriteSystemSettings(): Boolean {
        return if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            Settings.System.canWrite(context)
        } else {
            true
        }
    }

    private fun resolveCurrentHomePackage(): String {
        return try {
            val intent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
            }
            val pm = context.packageManager
            val resolved = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                pm.resolveActivity(
                    intent,
                    PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_DEFAULT_ONLY.toLong())
                )
            } else {
                @Suppress("DEPRECATION")
                pm.resolveActivity(intent, PackageManager.MATCH_DEFAULT_ONLY)
            }
            resolved?.activityInfo?.packageName ?: ""
        } catch (_: Exception) {
            ""
        }
    }

    private fun isDefaultHomeLauncher(): Boolean {
        val currentPkg = resolveCurrentHomePackage()
        if (currentPkg == context.packageName) return true
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(Context.ROLE_SERVICE) as? RoleManager
            if (roleManager != null && roleManager.isRoleHeld(RoleManager.ROLE_HOME)) {
                return true
            }
        }
        return false
    }

    @PluginMethod
    fun getDefaultLauncherStatus(call: PluginCall) {
        val canRequestRole = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(Context.ROLE_SERVICE) as? RoleManager
            roleManager?.isRoleAvailable(RoleManager.ROLE_HOME) == true
        } else {
            false
        }

        call.resolve(JSObject().apply {
            put("isDefault", isDefaultHomeLauncher())
            put("currentHomePackage", resolveCurrentHomePackage())
            put("packageName", context.packageName)
            put("canRequestRole", canRequestRole)
        })
    }

    @PluginMethod
    fun requestDefaultLauncher(call: PluginCall) {
        val forceSettings = call.getBoolean("forceSettings", false) ?: false
        if (isDefaultHomeLauncher() || forceSettings) {
            openHomeSettingsFallback(call)
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = context.getSystemService(Context.ROLE_SERVICE) as? RoleManager
            if (roleManager != null && roleManager.isRoleAvailable(RoleManager.ROLE_HOME)) {
                try {
                    val intent = roleManager.createRequestRoleIntent(RoleManager.ROLE_HOME)
                    startActivityForResult(call, intent, "onDefaultLauncherResult")
                    return
                } catch (_: Exception) {
                    // Переходимо до відкриття системних налаштувань Home App
                }
            }
        }

        openHomeSettingsFallback(call)
    }

    @ActivityCallback
    private fun onDefaultLauncherResult(call: PluginCall, @Suppress("UNUSED_PARAMETER") result: ActivityResult) {
        val isDefault = isDefaultHomeLauncher()
        if (!isDefault) {
            // Деякі оболонки (MIUI/HyperOS) відхиляють RoleManager-діалог без прямого відкриття вибору лаунчера
            openHomeSettingsFallback(call)
            return
        }
        call.resolve(JSObject().apply {
            put("isDefault", true)
            put("openedSettings", false)
        })
    }

    private fun openHomeSettingsFallback(call: PluginCall) {
        val actionsToTry = listOf(
            Settings.ACTION_HOME_SETTINGS,
            Settings.ACTION_MANAGE_DEFAULT_APPS_SETTINGS,
            Settings.ACTION_SETTINGS
        )

        for (action in actionsToTry) {
            try {
                val intent = Intent(action).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                call.resolve(JSObject().apply {
                    put("isDefault", isDefaultHomeLauncher())
                    put("openedSettings", true)
                })
                return
            } catch (_: Exception) {
                // Спробувати наступний системний екран
            }
        }

        try {
            val chooserIntent = Intent(Intent.ACTION_MAIN).apply {
                addCategory(Intent.CATEGORY_HOME)
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(Intent.createChooser(chooserIntent, "Оберіть системний лаунчер").apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            })
            call.resolve(JSObject().apply {
                put("isDefault", isDefaultHomeLauncher())
                put("openedSettings", true)
            })
        } catch (e: Exception) {
            call.reject("Не вдалося відкрити вибір системного лаунчера: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun openAndroidSettings(call: PluginCall) {
        val section = call.getString("section") ?: "main"
        val primaryAction = when (section) {
            "home" -> Settings.ACTION_HOME_SETTINGS
            "apps" -> Settings.ACTION_APPLICATION_SETTINGS
            "wifi" -> Settings.ACTION_WIFI_SETTINGS
            "bluetooth" -> Settings.ACTION_BLUETOOTH_SETTINGS
            "display" -> Settings.ACTION_DISPLAY_SETTINGS
            "sound" -> Settings.ACTION_SOUND_SETTINGS
            "battery" -> Intent.ACTION_POWER_USAGE_SUMMARY
            else -> Settings.ACTION_SETTINGS
        }

        val candidates = if (primaryAction == Settings.ACTION_SETTINGS) {
            listOf(Settings.ACTION_SETTINGS)
        } else {
            listOf(primaryAction, Settings.ACTION_SETTINGS)
        }

        for (action in candidates) {
            try {
                val intent = Intent(action).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                call.resolve(JSObject().apply {
                    put("opened", true)
                    put("section", section)
                    put("action", action)
                })
                return
            } catch (_: Exception) {
                // Спробувати загальні налаштування Android
            }
        }

        call.reject("Не вдалося відкрити системні налаштування Android")
    }

    @PluginMethod
    fun setFullscreenMode(call: PluginCall) {
        activity?.runOnUiThread {
            (activity as? MainActivity)?.applyImmersiveFullscreen()
        }
        call.resolve(JSObject().apply {
            put("applied", true)
        })
    }

    @PluginMethod
    fun checkWriteSettingsPermission(call: PluginCall) {
        val granted = canWriteSystemSettings()
        call.resolve(JSObject().apply {
            put("granted", granted)
            put("packageName", context.packageName)
        })
    }

    @PluginMethod
    fun requestWriteSettingsPermission(call: PluginCall) {
        if (canWriteSystemSettings()) {
            call.resolve(JSObject().apply {
                put("granted", true)
                put("openedSettings", false)
            })
            return
        }

        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.M) {
            try {
                val intent = Intent(
                    Settings.ACTION_MANAGE_WRITE_SETTINGS,
                    Uri.parse("package:${context.packageName}")
                ).apply {
                    addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                }
                context.startActivity(intent)
                call.resolve(JSObject().apply {
                    put("granted", false)
                    put("openedSettings", true)
                })
            } catch (e: Exception) {
                call.reject("Не вдалося відкрити системний екран дозволу WRITE_SETTINGS: ${e.localizedMessage}", e)
            }
        } else {
            call.resolve(JSObject().apply {
                put("granted", true)
                put("openedSettings", false)
            })
        }
    }

    @PluginMethod
    fun getSystemState(call: PluginCall) {
        try {
            val resolver = context.contentResolver
            val rawBrightness = Settings.System.getInt(
                resolver,
                Settings.System.SCREEN_BRIGHTNESS,
                200
            ).coerceIn(10, 255)
            val brightnessPercent = ((rawBrightness - 10) * 100f / 245f).toInt().coerceIn(5, 100)

            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            val curVol = audioManager.getStreamVolume(AudioManager.STREAM_MUSIC)
            val volumePercent = ((curVol * 100f) / maxVol).toInt().coerceIn(0, 100)

            val uiMode = context.resources.configuration.uiMode and Configuration.UI_MODE_NIGHT_MASK
            val isDark = uiMode == Configuration.UI_MODE_NIGHT_YES

            call.resolve(JSObject().apply {
                put("canWriteSettings", canWriteSystemSettings())
                put("brightness", brightnessPercent)
                put("volume", volumePercent)
                put("isDark", isDark)
            })
        } catch (e: Exception) {
            call.reject("Помилка зчитування системного стану: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun setScreenBrightness(call: PluginCall) {
        val percent = (call.getInt("brightness") ?: 100).coerceIn(5, 100)
        val systemValue = (10 + ((percent - 5) * 245f / 95f)).toInt().coerceIn(10, 255)
        val windowBrightness = (percent / 100f).coerceIn(0.05f, 1.0f)

        activity?.runOnUiThread {
            try {
                val params = activity.window.attributes
                params.screenBrightness = windowBrightness
                activity.window.attributes = params
            } catch (_: Exception) {
                // Ігноруємо помилку локального вікна
            }
        }

        if (!canWriteSystemSettings()) {
            call.resolve(JSObject().apply {
                put("appliedSystem", false)
                put("appliedWindow", true)
                put("needsPermission", true)
                put("brightness", percent)
            })
            return
        }

        try {
            val resolver = context.contentResolver
            Settings.System.putInt(
                resolver,
                Settings.System.SCREEN_BRIGHTNESS_MODE,
                Settings.System.SCREEN_BRIGHTNESS_MODE_MANUAL
            )
            Settings.System.putInt(
                resolver,
                Settings.System.SCREEN_BRIGHTNESS,
                systemValue
            )
            call.resolve(JSObject().apply {
                put("appliedSystem", true)
                put("appliedWindow", true)
                put("needsPermission", false)
                put("brightness", percent)
                put("rawValue", systemValue)
            })
        } catch (e: Exception) {
            call.reject("Не вдалося змінити системну яскравість: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun setSystemVolume(call: PluginCall) {
        val percent = (call.getInt("volume") ?: 75).coerceIn(0, 100)
        try {
            val audioManager = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
            val maxVol = audioManager.getStreamMaxVolume(AudioManager.STREAM_MUSIC).coerceAtLeast(1)
            val targetVol = ((percent / 100f) * maxVol).toInt().coerceIn(0, maxVol)
            audioManager.setStreamVolume(AudioManager.STREAM_MUSIC, targetVol, 0)

            call.resolve(JSObject().apply {
                put("applied", true)
                put("volume", percent)
                put("streamIndex", targetVol)
                put("streamMax", maxVol)
            })
        } catch (e: Exception) {
            call.reject("Не вдалося змінити гучність системи: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun setSystemNightLight(call: PluginCall) {
        val enabled = call.getBoolean("enabled", false) ?: false
        var appliedSystem = false

        if (canWriteSystemSettings()) {
            try {
                // Деякі пристрої AOSP підтримують запис системного прапорця нічного режиму
                appliedSystem = Settings.Secure.putInt(
                    context.contentResolver,
                    "night_display_activated",
                    if (enabled) 1 else 0
                )
            } catch (_: Exception) {
                appliedSystem = false
            }
        }

        call.resolve(JSObject().apply {
            put("applied", true)
            put("appliedSystem", appliedSystem)
            put("enabled", enabled)
        })
    }

    @PluginMethod
    fun setSystemTheme(call: PluginCall) {
        val theme = call.getString("theme") ?: "light"
        val dark = theme == "dark"

        activity?.runOnUiThread {
            try {
                AppCompatDelegate.setDefaultNightMode(
                    if (dark) AppCompatDelegate.MODE_NIGHT_YES else AppCompatDelegate.MODE_NIGHT_NO
                )
                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
                    val uiManager = context.getSystemService(Context.UI_MODE_SERVICE) as? UiModeManager
                    uiManager?.setApplicationNightMode(
                        if (dark) UiModeManager.MODE_NIGHT_YES else UiModeManager.MODE_NIGHT_NO
                    )
                }
            } catch (_: Exception) {
                // Ігноруємо обмеження конкретного виробника
            }
        }

        call.resolve(JSObject().apply {
            put("applied", true)
            put("theme", theme)
        })
    }

    private fun collectInstalledApps(): JSArray {
        val pm = context.packageManager
        val mainIntent = Intent(Intent.ACTION_MAIN, null).apply {
            addCategory(Intent.CATEGORY_LAUNCHER)
        }

        val resolveInfos: List<ResolveInfo> = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            pm.queryIntentActivities(
                mainIntent,
                PackageManager.ResolveInfoFlags.of(PackageManager.MATCH_ALL.toLong())
            )
        } else {
            @Suppress("DEPRECATION")
            pm.queryIntentActivities(mainIntent, 0)
        }

        val ownPackage = context.packageName
        val appsArray = JSArray()

        resolveInfos
            .filter { it.activityInfo.packageName != ownPackage }
            .distinctBy { it.activityInfo.packageName }
            .sortedBy { it.loadLabel(pm).toString().lowercase() }
            .forEach { info ->
                val pkgName = info.activityInfo.packageName
                val label = info.loadLabel(pm).toString()
                val iconDrawable = info.loadIcon(pm)
                val iconBase64 = drawableToBase64(iconDrawable)

                val versionName = try {
                    val pkgInfo = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
                        pm.getPackageInfo(pkgName, PackageManager.PackageInfoFlags.of(0))
                    } else {
                        @Suppress("DEPRECATION")
                        pm.getPackageInfo(pkgName, 0)
                    }
                    pkgInfo.versionName ?: "1.0"
                } catch (_: Exception) {
                    "1.0"
                }

                val appObj = JSObject().apply {
                    put("id", pkgName)
                    put("name", label)
                    put("packageName", pkgName)
                    put("version", versionName)
                    put("category", "Android")
                    put("iconBase64", iconBase64)
                }
                appsArray.put(appObj)
            }

        return appsArray
    }

    @PluginMethod
    fun getInstalledApps(call: PluginCall) {
        try {
            val result = JSObject().apply {
                put("apps", collectInstalledApps())
            }
            call.resolve(result)
        } catch (e: Exception) {
            call.reject("Не вдалося отримати список встановлених додатків: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun launchApp(call: PluginCall) {
        val packageName = call.getString("packageName")
        if (packageName.isNullOrBlank()) {
            call.reject("Параметр packageName обов'язковий")
            return
        }

        val freeform = call.getBoolean("freeform", true) ?: true

        try {
            val pm = context.packageManager
            val launchIntent = pm.getLaunchIntentForPackage(packageName)
            if (launchIntent == null) {
                call.reject("Додаток $packageName не знайдено або не має Activity запуску")
                return
            }

            launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)

            if (freeform && Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
                val options = ActivityOptions.makeBasic()
                val metrics = context.resources.displayMetrics
                val left = (metrics.widthPixels * 0.12).toInt()
                val top = (metrics.heightPixels * 0.10).toInt()
                val right = (metrics.widthPixels * 0.88).toInt()
                val bottom = (metrics.heightPixels * 0.84).toInt()
                options.setLaunchBounds(Rect(left, top, right, bottom))

                if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P) {
                    try {
                        val setWindowingMode = ActivityOptions::class.java.getMethod(
                            "setLaunchWindowingMode",
                            Int::class.javaPrimitiveType
                        )
                        setWindowingMode.invoke(options, 5)
                    } catch (_: Exception) {
                        // Захищений API залежить від виробника пристрою
                    }
                }

                context.startActivity(launchIntent, options.toBundle())
            } else {
                context.startActivity(launchIntent)
            }

            val result = JSObject().apply {
                put("launched", true)
                put("packageName", packageName)
                put("freeform", freeform)
            }
            call.resolve(result)
        } catch (e: Exception) {
            call.reject("Помилка запуску $packageName: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun uninstallApp(call: PluginCall) {
        val packageName = call.getString("packageName")
        if (packageName.isNullOrBlank()) {
            call.reject("Параметр packageName обов'язковий")
            return
        }

        try {
            val intent = Intent(Intent.ACTION_DELETE, Uri.parse("package:$packageName")).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)

            val result = JSObject().apply {
                put("requested", true)
                put("packageName", packageName)
            }
            call.resolve(result)
        } catch (e: Exception) {
            call.reject("Не вдалося ініціювати видалення $packageName: ${e.localizedMessage}", e)
        }
    }

    @PluginMethod
    fun openExternalUrl(call: PluginCall) {
        val url = call.getString("url")
        if (url.isNullOrBlank()) {
            call.reject("Параметр url обов'язковий")
            return
        }

        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url)).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
            }
            context.startActivity(intent)
            call.resolve(JSObject().apply { put("opened", true) })
        } catch (e: Exception) {
            call.reject("Не вдалося відкрити URL: ${e.localizedMessage}", e)
        }
    }

    private fun drawableToBase64(drawable: Drawable): String {
        val size = 96
        val bitmap: Bitmap = if (drawable is BitmapDrawable && drawable.bitmap != null) {
            Bitmap.createScaledBitmap(drawable.bitmap, size, size, true)
        } else {
            val bmp = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888)
            val canvas = Canvas(bmp)
            drawable.setBounds(0, 0, canvas.width, canvas.height)
            drawable.draw(canvas)
            bmp
        }

        val outputStream = ByteArrayOutputStream()
        bitmap.compress(Bitmap.CompressFormat.PNG, 90, outputStream)
        val bytes = outputStream.toByteArray()
        return "data:image/png;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
    }
}
