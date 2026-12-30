package com.haimobile

import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodCall
import io.flutter.plugin.common.MethodCallHandler
import io.flutter.plugin.common.MethodChannel

class MainActivity : FlutterActivity() {
    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        val channel = MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "hai_android")
        channel.setMethodCallHandler(object : MethodCallHandler {
            override fun onMethodCall(call: MethodCall, result: MethodChannel.Result) {
                if (call.method == "showNotification") {
                    val args = call.arguments as? Map<*, *>
                    val title = args?.get("title")?.toString() ?: ""
                    val text = args?.get("body")?.toString() ?: ""
                    HaiAndroid.showNotification(applicationContext, title, text)
                    result.success(true)
                } else {
                    result.notImplemented()
                }
            }
        })
    }
}
