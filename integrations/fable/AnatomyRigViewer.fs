namespace AnatomyRig.Viewer

open System
open Browser.Types
open Fable.Core
open Fable.Core.JsInterop

[<StringEnum>]
type CameraPreset =
    | [<CompiledName("three_quarter")>] ThreeQuarter
    | [<CompiledName("front")>] Front
    | [<CompiledName("side_right")>] SideRight
    | [<CompiledName("side_left")>] SideLeft
    | [<CompiledName("back")>] Back
    | [<CompiledName("top")>] Top

[<AllowNullLiteral>]
type MuscleZoneSpec =
    abstract id: string with get, set
    abstract label: string with get, set
    abstract group: string option with get, set
    abstract bone: string with get, set
    abstract material: string with get, set

[<AllowNullLiteral>]
type MuscleActivation =
    abstract primary: string[] with get, set
    abstract secondary: string[] with get, set

[<AllowNullLiteral>]
type MotionPhase =
    abstract t: float with get, set
    abstract label: string with get, set
    abstract cue: string with get, set
    abstract active_muscles: MuscleActivation with get, set
    abstract dofs: obj option with get, set

[<StringEnum>]
type ViewerThemePreset =
    | [<CompiledName("dark")>] Dark
    | [<CompiledName("light")>] Light
    | [<CompiledName("style-a2")>] StyleA2

[<StringEnum>]
type MotionCategory =
    | [<CompiledName("strength")>] Strength
    | [<CompiledName("cars")>] Cars
    | [<CompiledName("pails_rails")>] PailsRails
    | [<CompiledName("mobility")>] Mobility
    | [<CompiledName("locomotion")>] Locomotion
    | [<CompiledName("articulation")>] Articulation

[<StringEnum>]
type MotionDifficulty =
    | [<CompiledName("foundational")>] Foundational
    | [<CompiledName("intermediate")>] Intermediate
    | [<CompiledName("advanced")>] Advanced

[<StringEnum>]
type MotionProp =
    | [<CompiledName("none")>] NoProp
    | [<CompiledName("barbell")>] Barbell
    | [<CompiledName("trx")>] Trx

[<AllowNullLiteral>]
type MotionEntry =
    abstract id: string with get, set
    abstract name: string with get, set
    abstract description: string with get, set
    abstract glb: string with get, set
    abstract fps: int with get, set
    abstract duration_s: float with get, set
    abstract loop: bool with get, set
    abstract ground_contact: string option with get, set
    abstract category: MotionCategory option with get, set
    abstract equipment: string[] option with get, set
    abstract focus: string[] option with get, set
    abstract difficulty: MotionDifficulty option with get, set
    abstract tags: string[] option with get, set
    abstract prop: MotionProp option with get, set
    abstract recommended_views: CameraPreset[] with get, set
    abstract muscles: MuscleActivation with get, set
    abstract phases: MotionPhase[] with get, set

[<AllowNullLiteral>]
type MotionManifest =
    abstract schema_version: string with get, set
    abstract base_figure: string with get, set
    abstract muscle_mask: string option with get, set
    abstract muscle_zones: MuscleZoneSpec[] with get, set
    abstract motions: MotionEntry[] with get, set

[<AllowNullLiteral>]
type FrameState =
    abstract time: float with get, set
    abstract duration: float with get, set
    abstract playing: bool with get, set
    abstract phaseLabel: string with get, set
    abstract cue: string with get, set
    abstract primaryMuscles: string[] with get, set
    abstract secondaryMuscles: string[] with get, set

type MovementViewerOptions =
    abstract showFloor: bool option with get, set
    abstract showGrid: bool option with get, set
    abstract showProps: bool option with get, set
    abstract backgroundColor: obj option with get, set
    abstract theme: ViewerThemePreset option with get, set
    abstract initialPreset: CameraPreset option with get, set
    abstract autoPlay: bool option with get, set

type MountViewerConfig =
    inherit MovementViewerOptions
    abstract manifestUrl: string with get, set
    abstract assetBaseUrl: string option with get, set
    abstract initialMotion: string option with get, set
    abstract onFrame: (FrameState -> unit) option with get, set

[<AllowNullLiteral>]
type PostMessageBridgeOptions =
    abstract channel: string option with get, set
    abstract allowedOrigins: obj option with get, set
    abstract targetOrigin: string option with get, set
    abstract targetWindow: Window option with get, set
    abstract frameThrottleMs: int option with get, set

[<Import("MovementViewer", from = "anatomy-rig-viewer")>]
type MovementViewer(container: HTMLElement, ?options: MovementViewerOptions) =
    member _.loadManifest(manifestUrl: string, ?assetBaseUrl: string) : JS.Promise<MotionManifest> = jsNative
    member _.loadMotion(motionId: string) : JS.Promise<MotionEntry> = jsNative
    member _.setCameraPreset(preset: CameraPreset, ?immediate: bool) : unit = jsNative
    member _.setTheme(theme: ViewerThemePreset) : unit = jsNative
    member _.getTheme() : string = jsNative
    member _.captureSnapshot(?options: obj) : JS.Promise<Blob> = jsNative
    member _.captureSnapshotDataUrl(?options: obj) : string = jsNative
    member _.getManifest() : MotionManifest option = jsNative
    member _.getCurrentMotion() : MotionEntry option = jsNative
    member _.getFrameState() : FrameState option = jsNative
    member _.setFloorVisible(visible: bool) : unit = jsNative
    member _.setGridVisible(visible: bool) : unit = jsNative
    member _.setPropsVisible(visible: bool) : unit = jsNative
    member _.play() : unit = jsNative
    member _.pause() : unit = jsNative
    member _.togglePlay() : bool = jsNative
    member _.setSpeed(rate: float) : unit = jsNative
    member _.seek(timeSeconds: float) : unit = jsNative
    member _.setAutoMuscleHighlight(enabled: bool) : unit = jsNative
    member _.setHighlightedMuscles(primary: string[], ?secondary: string[]) : unit = jsNative
    member _.toggleManualMuscle(muscleId: string) : unit = jsNative
    member _.clearManualMuscles() : unit = jsNative
    member _.onFrame(cb: FrameState -> unit) : unit -> unit = jsNative
    member _.dispose() : unit = jsNative

[<AllowNullLiteral>]
type MountedMovementViewer =
    abstract viewer: MovementViewer with get
    abstract manifest: MotionManifest with get
    abstract motion: MotionEntry option with get
    abstract unsubscribeFrame: (unit -> unit) option with get

[<Import("mountMovementViewer", from = "anatomy-rig-viewer")>]
let mountMovementViewer (container: HTMLElement) (config: MountViewerConfig) : JS.Promise<MountedMovementViewer> =
    jsNative

[<Import("attachPostMessageBridge", from = "anatomy-rig-viewer")>]
let attachPostMessageBridge (viewer: MovementViewer) (options: PostMessageBridgeOptions) : unit -> unit =
    jsNative

let inline createOptions
    (?showFloor: bool, ?showGrid: bool, ?showProps: bool, ?backgroundColor: string, ?theme: ViewerThemePreset, ?initialPreset: CameraPreset, ?autoPlay: bool)
    : MovementViewerOptions =
    createObj [
        if showFloor.IsSome then "showFloor" ==> showFloor.Value
        if showGrid.IsSome then "showGrid" ==> showGrid.Value
        if showProps.IsSome then "showProps" ==> showProps.Value
        if backgroundColor.IsSome then "backgroundColor" ==> backgroundColor.Value
        if theme.IsSome then "theme" ==> theme.Value
        if initialPreset.IsSome then "initialPreset" ==> initialPreset.Value
        if autoPlay.IsSome then "autoPlay" ==> autoPlay.Value
    ] |> unbox

let inline createMountConfig
    (manifestUrl: string,
     ?assetBaseUrl: string,
     ?initialMotion: string,
     ?onFrame: FrameState -> unit,
     ?showFloor: bool,
     ?showGrid: bool,
     ?showProps: bool,
     ?backgroundColor: string,
     ?theme: ViewerThemePreset,
     ?initialPreset: CameraPreset,
     ?autoPlay: bool)
    : MountViewerConfig =
    createObj [
        "manifestUrl" ==> manifestUrl
        if assetBaseUrl.IsSome then "assetBaseUrl" ==> assetBaseUrl.Value
        if initialMotion.IsSome then "initialMotion" ==> initialMotion.Value
        if onFrame.IsSome then "onFrame" ==> System.Action<FrameState>(onFrame.Value)
        if showFloor.IsSome then "showFloor" ==> showFloor.Value
        if showGrid.IsSome then "showGrid" ==> showGrid.Value
        if showProps.IsSome then "showProps" ==> showProps.Value
        if backgroundColor.IsSome then "backgroundColor" ==> backgroundColor.Value
        if theme.IsSome then "theme" ==> theme.Value
        if initialPreset.IsSome then "initialPreset" ==> initialPreset.Value
        if autoPlay.IsSome then "autoPlay" ==> autoPlay.Value
    ] |> unbox
