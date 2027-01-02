allprojects {
    repositories {
        google()
        mavenCentral()
    }
}

val localAppData = System.getenv("LOCALAPPDATA")
val newBuildDir: Directory =
    if (!localAppData.isNullOrBlank()) {
        rootProject.layout.projectDirectory.dir("$localAppData/HAI-WEB/build")
    } else {
        rootProject.layout.buildDirectory.dir("../../build").get()
    }
rootProject.layout.buildDirectory.value(newBuildDir)

subprojects {
    val newSubprojectBuildDir: Directory = newBuildDir.dir(project.name)
    project.layout.buildDirectory.value(newSubprojectBuildDir)
}
subprojects {
    project.evaluationDependsOn(":app")
}

tasks.register<Delete>("clean") {
    delete(rootProject.layout.buildDirectory)
}
