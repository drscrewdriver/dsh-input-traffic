window.__ModuleLoader__.load({
	id: "dsh-input-traffic",
	factory: (require) => {
		var module = { exports: {} };
		var exports = module.exports;
		Object.defineProperty(exports, Symbol.toStringTag, { value: "Module" });
		let react = require("react");
		let _deepseek_ai_dsh_client_ui_primitives = require("@deepseek-ai/dsh-client-ui-primitives");
		let react_jsx_runtime = require("react/jsx-runtime");
		//#region src/client/locales.ts
		/** `steer` client dictionaries (zh / en / ja / ko / fr / de / it / ru / es / pt). */
		/** Dictionary namespace owned by this plugin. */
		const NS = "steer";
		/** Combined dictionary map covering all 10 languages. `satisfies` (not an
		* annotation) keeps the literal keys: 0.2.2-rc.3 `locale.register` requires `zh`
		* and `en` to be present in the type. */
		const dictionaries = {
			zh: {
				"family.title": "输入流量",
				"family.busyEnter": "busy-Enter 行为（本插件接管）",
				"family.desc": "普通回车在繁忙时进入排队（queue），不会打断当前回答；打断请用输入区的冻结/转向按钮。该行为由本插件自动接管，无需配置。",
				"queue.count": "{n} 条排队消息",
				"queue.edit": "编辑排队消息",
				"queue.edit.unsupported": "包含非文本内容，暂不支持编辑",
				"queue.save": "保存排队消息",
				"queue.cancelEdit": "取消编辑",
				"queue.remove": "删除排队消息",
				"queue.removeFailed": "删除失败：这条消息可能已经开始发送。",
				"queue.editFailed": "编辑失败：这条消息可能已经开始发送。",
				"queue.editFailed.pulledBack": "编辑失败，内容已退回主输入框，请确认后重新发送。",
				"steer.inflight": "{n} 条正在插入",
				"steer.now": "打断并输入",
				"steer.now.aria": "红色：打断当前动作并立即输入",
				"steer.now.unsupported": "队列含非文本内容，暂不支持打断",
				"steer.nowFailed": "打断失败，请重试。",
				"steer.next": "插话发送",
				"steer.next.aria": "黄色：当前动作结束后插入输入",
				"steer.nextFailed": "插话发送失败，请重试。",
				"steer.later": "排队到下一轮",
				"steer.later.aria": "绿色：排队，上一轮输入的动作都结束后再处理",
				"steer.revoke": "收回排队",
				"steer.revoke.aria": "绿色：撤销插入，收回排队（下一轮处理）",
				"steer.revoke.unsupported": "包含非文本内容，暂不支持收回",
				"steer.revokeFailed": "收回排队失败，请重试。",
				"steer.moveUp": "上移",
				"steer.moveDown": "下移",
				"steer.reorder.unsupported": "包含非文本内容，暂不支持排序",
				"steer.reorderFailed": "调整顺序失败，请重试。",
				"steer.reorderStale": "队列已变化，本次排序已取消，请重试。",
				"steer.dragReorder": "拖动调整顺序",
				"steer.pullBack": "打回输入框编辑",
				"steer.pullBack.unsupported": "包含非文本内容，暂不支持打回编辑",
				"steer.pullBack.composerBusy": "主输入框已有内容，请先发送或清空后再打回",
				"steer.pullBackFailed": "打回输入框失败，请重试。",
				"steer.badge.now": "打断中",
				"steer.badge.next": "插话中",
				"steer.badge.later": "排队",
				"steer.unavailable.running": "仅运行中可规划",
				"steer.clear": "取消并清空",
				"steer.clear.confirm": "确认清空？",
				"steer.clear.cancel": "取消清空",
				"steer.clear.aria": "取消当前执行并清空全部排队消息",
				"steer.clearFailed": "取消并清空失败，请重试。",
				"steer.freeze": "冻结入队",
				"steer.resume": "恢复入队",
				"steer.frozen": "已冻结：当前轮次完成后暂停，排队消息将在恢复后继续",
				"steer.frozenInput": "已冻结：主输入框已暂停，可在下方入队",
				"steer.frozenAdd": "入队到冻结队列",
				"steer.frozenAdd.placeholder": "冻结中：输入新指令后回车入队",
				"steer.frozenBadge": "已冻结",
				"steer.freezeFailed": "冻结失败，请重试。",
				"steer.resumeFailed": "恢复失败，请重试。"
			},
			en: {
				"family.title": "Input Traffic",
				"family.busyEnter": "busy-Enter behavior (managed by this plugin)",
				"family.desc": "Plain Enter queues while busy instead of interrupting; use the freeze/steer control in the composer to interrupt. Managed automatically — nothing to configure.",
				"queue.count": "{n} queued messages",
				"queue.edit": "Edit queued message",
				"queue.edit.unsupported": "Contains non-text content; editing is unsupported",
				"queue.save": "Save queued message",
				"queue.cancelEdit": "Cancel edit",
				"queue.remove": "Remove queued message",
				"queue.removeFailed": "Remove failed: the message may have started sending.",
				"queue.editFailed": "Edit failed: the message may have started sending.",
				"queue.editFailed.pulledBack": "Edit failed; the content was moved back to the composer, please review and resend.",
				"steer.inflight": "{n} inserting",
				"steer.now": "Interrupt and send",
				"steer.now.aria": "Red: interrupt the running action and send now",
				"steer.now.unsupported": "The queue contains non-text content; interrupting is unsupported",
				"steer.nowFailed": "Interrupt failed, please retry.",
				"steer.next": "Send after action",
				"steer.next.aria": "Yellow: insert after the current action finishes",
				"steer.nextFailed": "Steering failed, please retry.",
				"steer.later": "Queue for next turn",
				"steer.later.aria": "Green: queue; processed after all previously steered actions finish",
				"steer.revoke": "Pull back to queue",
				"steer.revoke.aria": "Green: revoke the insertion and queue for the next turn",
				"steer.revoke.unsupported": "Contains non-text content; revoking is unsupported",
				"steer.revokeFailed": "Revoke failed, please retry.",
				"steer.moveUp": "Move up",
				"steer.moveDown": "Move down",
				"steer.reorder.unsupported": "Contains non-text content; reordering is unsupported",
				"steer.reorderFailed": "Reorder failed, please retry.",
				"steer.reorderStale": "The queue changed; this reorder was cancelled, please retry.",
				"steer.dragReorder": "Drag to reorder",
				"steer.pullBack": "Edit in composer",
				"steer.pullBack.unsupported": "Contains non-text content; pulling back is unsupported",
				"steer.pullBack.composerBusy": "The composer already has content; send or clear it first",
				"steer.pullBackFailed": "Pull back failed, please retry.",
				"steer.badge.now": "interrupting",
				"steer.badge.next": "steering",
				"steer.badge.later": "queued",
				"steer.unavailable.running": "Planning requires a running session",
				"steer.clear": "Cancel and clear",
				"steer.clear.confirm": "Confirm clear?",
				"steer.clear.cancel": "Cancel clearing",
				"steer.clear.aria": "Cancel the current run and clear all queued messages",
				"steer.clearFailed": "Cancel and clear failed, please retry.",
				"steer.freeze": "Freeze & enqueue",
				"steer.resume": "Resume & enqueue",
				"steer.frozen": "Frozen: the current turn finishes, then the queue pauses until resumed",
				"steer.frozenInput": "Frozen: composer paused — enqueue below",
				"steer.frozenAdd": "Enqueue to frozen queue",
				"steer.frozenAdd.placeholder": "Frozen: type an instruction, Enter to enqueue",
				"steer.frozenBadge": "frozen",
				"steer.freezeFailed": "Freeze failed, please retry.",
				"steer.resumeFailed": "Resume failed, please retry."
			},
			ja: {
				"family.title": "入力トラフィック",
				"family.busyEnter": "busy-Enter 動作（本プラグインが管理）",
				"family.desc": "通常の Enter はビジー時にキューへ入ります（割り込みなし）。割り込みは入力欄の凍結/ステアで。自動管理のため設定不要。",
				"queue.count": "{n} 件のキューイング済みメッセージ",
				"queue.edit": "キューイング済みメッセージを編集",
				"queue.edit.unsupported": "非テキストコンテンツが含まれており、編集はサポートされていません",
				"queue.save": "キューイング済みメッセージを保存",
				"queue.cancelEdit": "編集をキャンセル",
				"queue.remove": "キューイング済みメッセージを削除",
				"queue.removeFailed": "削除失敗：メッセージの送信が既に開始されている可能性があります。",
				"queue.editFailed": "編集失敗：メッセージの送信が既に開始されている可能性があります。",
				"queue.editFailed.pulledBack": "編集失敗。コンテンツはコンポーザに戻されました。確認後再送信してください。",
				"steer.inflight": "{n} 件挿入中",
				"steer.now": "中断して送信",
				"steer.now.aria": "赤：実行中のアクションを中断して即座に送信",
				"steer.now.unsupported": "キューに非テキストコンテンツが含まれるため、中断はサポートされていません",
				"steer.nowFailed": "中断失敗。再試行してください。",
				"steer.next": "アクション後に送信",
				"steer.next.aria": "黄：現在のアクション完了後に挿入",
				"steer.nextFailed": "ステア失敗。再試行してください。",
				"steer.later": "次のターンまでキューイング",
				"steer.later.aria": "緑：キューイング。以前のステア済みアクションがすべて完了してから処理",
				"steer.revoke": "キューに戻す",
				"steer.revoke.aria": "緑：挿入を取り消し、次のターンまでキューイング",
				"steer.revoke.unsupported": "非テキストコンテンツが含まれており、取り消しはサポートされていません",
				"steer.revokeFailed": "取り消し失敗。再試行してください。",
				"steer.moveUp": "上へ移動",
				"steer.moveDown": "下へ移動",
				"steer.reorder.unsupported": "非テキストコンテンツが含まれており、並べ替えはサポートされていません",
				"steer.reorderFailed": "並べ替え失敗。再試行してください。",
				"steer.reorderStale": "キューが変更されました。本次の並べ替えはキャンセルされました。再試行してください。",
				"steer.dragReorder": "ドラッグして並べ替え",
				"steer.pullBack": "コンポーザに送り直して編集",
				"steer.pullBack.unsupported": "非テキストコンテンツが含まれており、送り直しはサポートされていません",
				"steer.pullBack.composerBusy": "コンポーザに既にコンテンツがあります。送信またはクリアしてください",
				"steer.pullBackFailed": "送り直し失敗。再試行してください。",
				"steer.badge.now": "中断中",
				"steer.badge.next": "ステア中",
				"steer.badge.later": "キューイング済み",
				"steer.unavailable.running": "実行中のみプランニング可能",
				"steer.clear": "取り消して全消去",
				"steer.clear.confirm": "消去を確認？",
				"steer.clear.cancel": "消去をキャンセル",
				"steer.clear.aria": "実行を停止し、すべてのキューイング済みメッセージを消去",
				"steer.clearFailed": "取り消して全消去失敗。再試行してください。",
				"steer.freeze": "凍結してエンキュー",
				"steer.resume": "再開してエンキュー",
				"steer.frozen": "凍結中：現在のターン完了後一時停止、再開後にキューが継続",
				"steer.frozenInput": "凍結中：入力欄は停止、下からエンキューできます",
				"steer.frozenAdd": "凍結キューにエンキュー",
				"steer.frozenAdd.placeholder": "凍結中：指示を入力し Enter でエンキュー",
				"steer.frozenBadge": "凍結済み",
				"steer.freezeFailed": "凍結失敗。再試行してください。",
				"steer.resumeFailed": "再開失敗。再試行してください。"
			},
			ko: {
				"family.title": "입력 트래픽",
				"family.busyEnter": "busy-Enter 동작(이 플러그인이 관리)",
				"family.desc": "일반 Enter는 사용 중일 때 큐에 들어가 현재 답변을 끊지 않습니다. 중단이 필요하면 입력 창의 동결/스티어 버튼을 사용하세요. 자동 관리되므로 설정이 없습니다.",
				"queue.count": "{n}개 대기열 메시지",
				"queue.edit": "대기열 메시지 편집",
				"queue.edit.unsupported": "비텍스트 콘텐츠가 포함되어 있어 편집이 지원되지 않습니다",
				"queue.save": "대기열 메시지 저장",
				"queue.cancelEdit": "편집 취소",
				"queue.remove": "대기열 메시지 삭제",
				"queue.removeFailed": "삭제 실패: 메시지 전송이 이미 시작되었을 수 있습니다.",
				"queue.editFailed": "편집 실패: 메시지 전송이 이미 시작되었을 수 있습니다.",
				"queue.editFailed.pulledBack": "편집 실패. 콘텐츠가 컴포저로 돌아갔습니다. 확인 후 다시 전송하세요.",
				"steer.inflight": "{n}개 삽입 중",
				"steer.now": "중단 후 전송",
				"steer.now.aria": "빨간색: 실행 중인 액션을 중단하고 즉시 전송",
				"steer.now.unsupported": "대기열에 비텍스트 콘텐츠가 있어 중단이 지원되지 않습니다",
				"steer.nowFailed": "중단 실패. 다시 시도하세요.",
				"steer.next": "액션 후 전송",
				"steer.next.aria": "노란색: 현재 액션 완료 후 삽입",
				"steer.nextFailed": "스티어 실패. 다시 시도하세요.",
				"steer.later": "다음 턴까지 대기",
				"steer.later.aria": "초록색: 대기. 이전 스티어된 액션이 모두 완료된 후 처리",
				"steer.revoke": "대기열로 되돌리기",
				"steer.revoke.aria": "초록색: 삽입 취소, 다음 턴까지 대기",
				"steer.revoke.unsupported": "비텍스트 콘텐츠가 포함되어 있어 취소가 지원되지 않습니다",
				"steer.revokeFailed": "취소 실패. 다시 시도하세요.",
				"steer.moveUp": "위로 이동",
				"steer.moveDown": "아래로 이동",
				"steer.reorder.unsupported": "비텍스트 콘텐츠가 포함되어 있어 재정렬이 지원되지 않습니다",
				"steer.reorderFailed": "재정렬 실패. 다시 시도하세요.",
				"steer.reorderStale": "대기열이 변경되었습니다. 이번 재정렬이 취소되었습니다. 다시 시도하세요.",
				"steer.dragReorder": "드래그로 재정렬",
				"steer.pullBack": "컴포저로 되돌려 편집",
				"steer.pullBack.unsupported": "비텍스트 콘텐츠가 포함되어 있어 되돌리기가 지원되지 않습니다",
				"steer.pullBack.composerBusy": "컴포저에 이미 콘텐츠가 있습니다. 먼저 전송하거나 비우세요",
				"steer.pullBackFailed": "되돌리기 실패. 다시 시도하세요.",
				"steer.badge.now": "중단 중",
				"steer.badge.next": "스티어 중",
				"steer.badge.later": "대기열",
				"steer.unavailable.running": "실행 중에만 계획 가능",
				"steer.clear": "취소 후 전체 지우기",
				"steer.clear.confirm": "지우기 확인?",
				"steer.clear.cancel": "지우기 취소",
				"steer.clear.aria": "현재 실행을 중지하고 모든 대기열 메시지를 지우기",
				"steer.clearFailed": "취소 후 전체 지우기 실패. 다시 시도하세요.",
				"steer.freeze": "동결 후 인큐",
				"steer.resume": "재개 후 인큐",
				"steer.frozen": "동결됨: 현재 턴 완료 후 일시정지, 재개 시 대기열 계속",
				"steer.frozenInput": "동결됨: 입력창 정지 — 아래에서 인큐하세요",
				"steer.frozenAdd": "동결 대기열에 인큐",
				"steer.frozenAdd.placeholder": "동결됨: 지시 입력 후 Enter 로 인큐",
				"steer.frozenBadge": "동결됨",
				"steer.freezeFailed": "동결 실패. 다시 시도하세요.",
				"steer.resumeFailed": "재개 실패. 다시 시도하세요."
			},
			fr: {
				"family.title": "Trafic d'entrée",
				"family.busyEnter": "Comportement busy-Enter (géré par ce plugin)",
				"family.desc": "Entrée simple met en file d'attente quand occupé sans interrompre ; utilisez le bouton geler/rediriger du composeur pour interrompre. Géré automatiquement — rien à configurer.",
				"queue.count": "{n} messages en file d'attente",
				"queue.edit": "Modifier le message en file d'attente",
				"queue.edit.unsupported": "Contient du contenu non textuel ; modification non prise en charge",
				"queue.save": "Enregistrer le message en file d'attente",
				"queue.cancelEdit": "Annuler la modification",
				"queue.remove": "Supprimer le message en file d'attente",
				"queue.removeFailed": "Échec de la suppression : le message a peut-être commencé à être envoyé.",
				"queue.editFailed": "Échec de la modification : le message a peut-être commencé à être envoyé.",
				"queue.editFailed.pulledBack": "Échec de la modification ; le contenu a été renvoyé au composeur, veuillez vérifier et renvoyer.",
				"steer.inflight": "{n} en cours d'insertion",
				"steer.now": "Interrompre et envoyer",
				"steer.now.aria": "Rouge : interrompre l'action en cours et envoyer immédiatement",
				"steer.now.unsupported": "La file contient du contenu non textuel ; interruption non prise en charge",
				"steer.nowFailed": "Échec de l'interruption, veuillez réessayer.",
				"steer.next": "Envoyer après l'action",
				"steer.next.aria": "Jaune : insérer après la fin de l'action en cours",
				"steer.nextFailed": "Échec de la redirection, veuillez réessayer.",
				"steer.later": "Mettre en file pour le prochain tour",
				"steer.later.aria": "Vert : mettre en file ; traité après la fin de toutes les actions redirigées",
				"steer.revoke": "Rappeler en file d'attente",
				"steer.revoke.aria": "Vert : annuler l'insertion et mettre en file pour le prochain tour",
				"steer.revoke.unsupported": "Contient du contenu non textuel ; rappel non pris en charge",
				"steer.revokeFailed": "Échec du rappel, veuillez réessayer.",
				"steer.moveUp": "Déplacer vers le haut",
				"steer.moveDown": "Déplacer vers le bas",
				"steer.reorder.unsupported": "Contient du contenu non textuel ; réordonnancement non pris en charge",
				"steer.reorderFailed": "Échec du réordonnancement, veuillez réessayer.",
				"steer.reorderStale": "La file a changé ; ce réordonnancement a été annulé, veuillez réessayer.",
				"steer.dragReorder": "Glisser pour réordonner",
				"steer.pullBack": "Renvoyer au composeur pour modification",
				"steer.pullBack.unsupported": "Contient du contenu non textuel ; renvoi non pris en charge",
				"steer.pullBack.composerBusy": "Le composeur contient déjà du contenu ; envoyez ou effacez d'abord",
				"steer.pullBackFailed": "Échec du renvoi au composeur, veuillez réessayer.",
				"steer.badge.now": "interruption",
				"steer.badge.next": "redirection",
				"steer.badge.later": "en file",
				"steer.unavailable.running": "Planification possible uniquement en cours d'exécution",
				"steer.clear": "Annuler et tout effacer",
				"steer.clear.confirm": "Confirmer l'effacement ?",
				"steer.clear.cancel": "Annuler l'effacement",
				"steer.clear.aria": "Annuler l'exécution en cours et effacer tous les messages en file d'attente",
				"steer.clearFailed": "Échec de l'annulation et de l'effacement, veuillez réessayer.",
				"steer.freeze": "Geler et mettre en file",
				"steer.resume": "Reprendre et mettre en file",
				"steer.frozen": "Gélé : le tour en cours se termine puis la file est suspendue jusqu'à la reprise",
				"steer.frozenInput": "Gélé : saisie suspendue — mettre en file ci-dessous",
				"steer.frozenAdd": "Mettre en file gelée",
				"steer.frozenAdd.placeholder": "Gélé : saisissez une instruction, Entrée pour mettre en file",
				"steer.frozenBadge": "gelé",
				"steer.freezeFailed": "Échec du gel, veuillez réessayer.",
				"steer.resumeFailed": "Échec de la reprise, veuillez réessayer."
			},
			de: {
				"family.title": "Eingabeverkehr",
				"family.busyEnter": "Busy-Enter-Verhalten (von diesem Plugin verwaltet)",
				"family.desc": "Einfaches Enter reiht bei Beschäftigung ein, statt zu unterbrechen; zum Unterbrechen die Einfrieren/Steuern-Schaltfläche im Composer verwenden. Automatisch verwaltet — keine Konfiguration nötig.",
				"queue.count": "{n} Nachrichten in der Warteschlange",
				"queue.edit": "Warteschlangennachricht bearbeiten",
				"queue.edit.unsupported": "Enthält Nicht-Text-Inhalt; Bearbeiten nicht unterstützt",
				"queue.save": "Warteschlangennachricht speichern",
				"queue.cancelEdit": "Bearbeitung abbrechen",
				"queue.remove": "Warteschlangennachricht entfernen",
				"queue.removeFailed": "Entfernen fehlgeschlagen: Die Nachricht wurde möglicherweise bereits gesendet.",
				"queue.editFailed": "Bearbeiten fehlgeschlagen: Die Nachricht wurde möglicherweise bereits gesendet.",
				"queue.editFailed.pulledBack": "Bearbeiten fehlgeschlagen; Inhalt wurde in den Composer zurückverschoben, bitte prüfen und erneut senden.",
				"steer.inflight": "{n} werden eingefügt",
				"steer.now": "Unterbrechen und senden",
				"steer.now.aria": "Rot: Laufende Aktion unterbrechen und sofort senden",
				"steer.now.unsupported": "Warteschlange enthält Nicht-Text-Inhalt; Unterbrechen nicht unterstützt",
				"steer.nowFailed": "Unterbrechen fehlgeschlagen, bitte erneut versuchen.",
				"steer.next": "Nach Aktion senden",
				"steer.next.aria": "Gelb: Nach Abschluss der aktuellen Aktion einfügen",
				"steer.nextFailed": "Steuerung fehlgeschlagen, bitte erneut versuchen.",
				"steer.later": "Für nächste Runde einreihen",
				"steer.later.aria": "Grün: Einreihen; Verarbeitung nach Abschluss aller zuvor gesteuerten Aktionen",
				"steer.revoke": "Zurück in Warteschlange",
				"steer.revoke.aria": "Grün: Einfügung widerrufen und für nächste Runde einreihen",
				"steer.revoke.unsupported": "Enthält Nicht-Text-Inhalt; Widerrufen nicht unterstützt",
				"steer.revokeFailed": "Widerrufen fehlgeschlagen, bitte erneut versuchen.",
				"steer.moveUp": "Nach oben",
				"steer.moveDown": "Nach unten",
				"steer.reorder.unsupported": "Enthält Nicht-Text-Inhalt; Umsortieren nicht unterstützt",
				"steer.reorderFailed": "Umsortieren fehlgeschlagen, bitte erneut versuchen.",
				"steer.reorderStale": "Warteschlange geändert; Umsortierung abgebrochen, bitte erneut versuchen.",
				"steer.dragReorder": "Ziehen zum Umsortieren",
				"steer.pullBack": "In Composer zurückholen",
				"steer.pullBack.unsupported": "Enthält Nicht-Text-Inhalt; Zurückholen nicht unterstützt",
				"steer.pullBack.composerBusy": "Composer enthält bereits Inhalt; zuerst senden oder leeren",
				"steer.pullBackFailed": "Zurückholen fehlgeschlagen, bitte erneut versuchen.",
				"steer.badge.now": "unterbricht",
				"steer.badge.next": "steuert",
				"steer.badge.later": "eingereiht",
				"steer.unavailable.running": "Planung nur während der Ausführung möglich",
				"steer.clear": "Abbrechen und leeren",
				"steer.clear.confirm": "Leeren bestätigen?",
				"steer.clear.cancel": "Leeren abbrechen",
				"steer.clear.aria": "Aktuelle Ausführung abbrechen und alle Warteschlangennachrichten leeren",
				"steer.clearFailed": "Abbrechen und Leeren fehlgeschlagen, bitte erneut versuchen.",
				"steer.freeze": "Einfrieren & einreihen",
				"steer.resume": "Fortsetzen & einreihen",
				"steer.frozen": "Eingefroren: Aktuelle Runde endet, dann pausiert die Warteschlange bis zur Fortsetzung",
				"steer.frozenInput": "Eingefroren: Eingabe pausiert — unten einreihen",
				"steer.frozenAdd": "In eingefrorene Warteschlange einreihen",
				"steer.frozenAdd.placeholder": "Eingefroren: Anweisung eingeben, Enter zum Einreihen",
				"steer.frozenBadge": "eingefroren",
				"steer.freezeFailed": "Einfrieren fehlgeschlagen, bitte erneut versuchen.",
				"steer.resumeFailed": "Fortsetzen fehlgeschlagen, bitte erneut versuchen."
			},
			it: {
				"family.title": "Traffico di input",
				"family.busyEnter": "Comportamento busy-Enter (gestito da questo plugin)",
				"family.desc": "Invio semplice accoda quando occupato senza interrompere; usa il pulsante congela/devia nel compositore per interrompere. Gestito automaticamente — nessuna configurazione necessaria.",
				"queue.count": "{n} messaggi in coda",
				"queue.edit": "Modifica messaggio in coda",
				"queue.edit.unsupported": "Contiene contenuto non testuale; modifica non supportata",
				"queue.save": "Salva messaggio in coda",
				"queue.cancelEdit": "Annulla modifica",
				"queue.remove": "Rimuovi messaggio in coda",
				"queue.removeFailed": "Rimozione fallita: il messaggio potrebbe aver iniziato l'invio.",
				"queue.editFailed": "Modifica fallita: il messaggio potrebbe aver iniziato l'invio.",
				"queue.editFailed.pulledBack": "Modifica fallita; il contenuto è stato riportato nel compositore, verificare e reinviare.",
				"steer.inflight": "{n} in inserimento",
				"steer.now": "Interrompi e invia",
				"steer.now.aria": "Rosso: interrompi l'azione in corso e invia immediatamente",
				"steer.now.unsupported": "La coda contiene contenuto non testuale; interruzione non supportata",
				"steer.nowFailed": "Interruzione fallita, riprovare.",
				"steer.next": "Invia dopo l'azione",
				"steer.next.aria": "Giallo: inserisci al termine dell'azione corrente",
				"steer.nextFailed": "Deviazione fallita, riprovare.",
				"steer.later": "Accoda per il prossimo turno",
				"steer.later.aria": "Verde: accoda; elaborato al termine di tutte le azioni deviate precedenti",
				"steer.revoke": "Riporta in coda",
				"steer.revoke.aria": "Verde: revoca l'inserimento e accoda per il prossimo turno",
				"steer.revoke.unsupported": "Contiene contenuto non testuale; revoca non supportata",
				"steer.revokeFailed": "Revoca fallita, riprovare.",
				"steer.moveUp": "Sposta su",
				"steer.moveDown": "Sposta giù",
				"steer.reorder.unsupported": "Contiene contenuto non testuale; riordino non supportato",
				"steer.reorderFailed": "Riordino fallito, riprovare.",
				"steer.reorderStale": "La coda è cambiata; riordino annullato, riprovare.",
				"steer.dragReorder": "Trascina per riordinare",
				"steer.pullBack": "Riporta nel compositore per modifica",
				"steer.pullBack.unsupported": "Contiene contenuto non testuale; riporto non supportato",
				"steer.pullBack.composerBusy": "Il compositore contiene già contenuto; inviare o svuotare prima",
				"steer.pullBackFailed": "Riporto nel compositore fallito, riprovare.",
				"steer.badge.now": "interruzione",
				"steer.badge.next": "deviazione",
				"steer.badge.later": "in coda",
				"steer.unavailable.running": "Pianificazione disponibile solo durante l'esecuzione",
				"steer.clear": "Annulla e svuota",
				"steer.clear.confirm": "Confermare lo svuotamento?",
				"steer.clear.cancel": "Annulla svuotamento",
				"steer.clear.aria": "Annulla l'esecuzione corrente e svuota tutti i messaggi in coda",
				"steer.clearFailed": "Annullamento e svuotamento falliti, riprovare.",
				"steer.freeze": "Congela e accoda",
				"steer.resume": "Riprendi e accoda",
				"steer.frozen": "Congelato: il turno corrente termina, poi la coda si sospende fino alla ripresa",
				"steer.frozenInput": "Congelato: input sospeso — accoda sotto",
				"steer.frozenAdd": "Accoda alla coda congelata",
				"steer.frozenAdd.placeholder": "Congelato: digita un'istruzione, Invio per accodare",
				"steer.frozenBadge": "congelato",
				"steer.freezeFailed": "Congelamento fallito, riprovare.",
				"steer.resumeFailed": "Ripresa fallita, riprovare."
			},
			ru: {
				"family.title": "Входящий поток",
				"family.busyEnter": "Поведение busy-Enter (управляется этим плагином)",
				"family.desc": "Обычный Enter ставит в очередь при занятости, не прерывая; для прерывания используйте кнопку заморозки/перенаправления в поле ввода. Управляется автоматически — настройка не требуется.",
				"queue.count": "{n} сообщений в очереди",
				"queue.edit": "Редактировать сообщение в очереди",
				"queue.edit.unsupported": "Содержит нетекстовый контент; редактирование не поддерживается",
				"queue.save": "Сохранить сообщение в очереди",
				"queue.cancelEdit": "Отменить редактирование",
				"queue.remove": "Удалить сообщение из очереди",
				"queue.removeFailed": "Не удалось удалить: сообщение, возможно, уже отправляется.",
				"queue.editFailed": "Не удалось отредактировать: сообщение, возможно, уже отправляется.",
				"queue.editFailed.pulledBack": "Не удалось отредактировать; содержимое возвращено в поле ввода, проверьте и отправьте снова.",
				"steer.inflight": "{n} вставляется",
				"steer.now": "Прервать и отправить",
				"steer.now.aria": "Красный: прервать текущее действие и отправить немедленно",
				"steer.now.unsupported": "Очередь содержит нетекстовый контент; прерывание не поддерживается",
				"steer.nowFailed": "Не удалось прервать, повторите.",
				"steer.next": "Отправить после действия",
				"steer.next.aria": "Жёлтый: вставить после завершения текущего действия",
				"steer.nextFailed": "Не удалось перенаправить, повторите.",
				"steer.later": "В очередь на следующий ход",
				"steer.later.aria": "Зелёный: в очередь; обработка после завершения всех предыдущих перенаправленных действий",
				"steer.revoke": "Отозвать в очередь",
				"steer.revoke.aria": "Зелёный: отменить вставку и поставить в очередь на следующий ход",
				"steer.revoke.unsupported": "Содержит нетекстовый контент; отзыв не поддерживается",
				"steer.revokeFailed": "Не удалось отозвать, повторите.",
				"steer.moveUp": "Вверх",
				"steer.moveDown": "Вниз",
				"steer.reorder.unsupported": "Содержит нетекстовый контент; пересортировка не поддерживается",
				"steer.reorderFailed": "Не удалось пересортировать, повторите.",
				"steer.reorderStale": "Очередь изменилась; пересортировка отменена, повторите.",
				"steer.dragReorder": "Перетащите для пересортировки",
				"steer.pullBack": "Вернуть в поле ввода",
				"steer.pullBack.unsupported": "Содержит нетекстовый контент; возврат не поддерживается",
				"steer.pullBack.composerBusy": "В поле ввода уже есть содержимое; отправьте или очистите сначала",
				"steer.pullBackFailed": "Не удалось вернуть в поле ввода, повторите.",
				"steer.badge.now": "прерывание",
				"steer.badge.next": "перенаправление",
				"steer.badge.later": "в очереди",
				"steer.unavailable.running": "Планирование доступно только во время выполнения",
				"steer.clear": "Отменить и очистить",
				"steer.clear.confirm": "Подтвердить очистку?",
				"steer.clear.cancel": "Отменить очистку",
				"steer.clear.aria": "Отменить текущее выполнение и очистить все сообщения в очереди",
				"steer.clearFailed": "Не удалось отменить и очистить, повторите.",
				"steer.freeze": "Заморозить и в очередь",
				"steer.resume": "Продолжить и в очередь",
				"steer.frozen": "Заморожено: текущий ход завершится, затем очередь приостановится до возобновления",
				"steer.frozenInput": "Заморожено: ввод приостановлен — добавьте ниже",
				"steer.frozenAdd": "В замороженную очередь",
				"steer.frozenAdd.placeholder": "Заморожено: введите инструкцию, Enter для добавления",
				"steer.frozenBadge": "заморожено",
				"steer.freezeFailed": "Не удалось заморозить, повторите.",
				"steer.resumeFailed": "Не удалось возобновить, повторите."
			},
			es: {
				"family.title": "Tráfico de entrada",
				"family.busyEnter": "Comportamiento busy-Enter (gestionado por este plugin)",
				"family.desc": "Enter simple pone en cola cuando está ocupado sin interrumpir; usa el botón congelar/redirigir del compositor para interrumpir. Gestionado automáticamente — nada que configurar.",
				"queue.count": "{n} mensajes en cola",
				"queue.edit": "Editar mensaje en cola",
				"queue.edit.unsupported": "Contiene contenido no textual; edición no compatible",
				"queue.save": "Guardar mensaje en cola",
				"queue.cancelEdit": "Cancelar edición",
				"queue.remove": "Eliminar mensaje en cola",
				"queue.removeFailed": "Error al eliminar: el mensaje puede haber comenzado a enviarse.",
				"queue.editFailed": "Error al editar: el mensaje puede haber comenzado a enviarse.",
				"queue.editFailed.pulledBack": "Error al editar; el contenido fue devuelto al compositor, revise y reenvíe.",
				"steer.inflight": "{n} insertándose",
				"steer.now": "Interrumpir y enviar",
				"steer.now.aria": "Rojo: interrumpir la acción en curso y enviar inmediatamente",
				"steer.now.unsupported": "La cola contiene contenido no textual; interrupción no compatible",
				"steer.nowFailed": "Error al interrumpir, inténtelo de nuevo.",
				"steer.next": "Enviar después de la acción",
				"steer.next.aria": "Amarillo: insertar después de que termine la acción actual",
				"steer.nextFailed": "Error al redirigir, inténtelo de nuevo.",
				"steer.later": "Encolar para el próximo turno",
				"steer.later.aria": "Verde: encolar; se procesa cuando terminen todas las acciones redirigidas previas",
				"steer.revoke": "Devolver a la cola",
				"steer.revoke.aria": "Verde: revocar la inserción y encolar para el próximo turno",
				"steer.revoke.unsupported": "Contiene contenido no textual; revocación no compatible",
				"steer.revokeFailed": "Error al revocar, inténtelo de nuevo.",
				"steer.moveUp": "Mover arriba",
				"steer.moveDown": "Mover abajo",
				"steer.reorder.unsupported": "Contiene contenido no textual; reordenación no compatible",
				"steer.reorderFailed": "Error al reordenar, inténtelo de nuevo.",
				"steer.reorderStale": "La cola cambió; reordenación cancelada, inténtelo de nuevo.",
				"steer.dragReorder": "Arrastrar para reordenar",
				"steer.pullBack": "Devolver al compositor para editar",
				"steer.pullBack.unsupported": "Contiene contenido no textual; devolución no compatible",
				"steer.pullBack.composerBusy": "El compositor ya tiene contenido; envíe o vacíe primero",
				"steer.pullBackFailed": "Error al devolver al compositor, inténtelo de nuevo.",
				"steer.badge.now": "interrumpiendo",
				"steer.badge.next": "redirigiendo",
				"steer.badge.later": "en cola",
				"steer.unavailable.running": "Planificación solo disponible durante la ejecución",
				"steer.clear": "Cancelar y vaciar",
				"steer.clear.confirm": "¿Confirmar vaciado?",
				"steer.clear.cancel": "Cancelar vaciado",
				"steer.clear.aria": "Cancelar la ejecución actual y vaciar todos los mensajes en cola",
				"steer.clearFailed": "Error al cancelar y vaciar, inténtelo de nuevo.",
				"steer.freeze": "Congelar y encolar",
				"steer.resume": "Reanudar y encolar",
				"steer.frozen": "Congelado: el turno actual termina y la cola se pausa hasta la reanudación",
				"steer.frozenInput": "Congelado: entrada suspendida — encola abajo",
				"steer.frozenAdd": "Encolar en la cola congelada",
				"steer.frozenAdd.placeholder": "Congelado: escribe una instrucción, Intro para encolar",
				"steer.frozenBadge": "congelado",
				"steer.freezeFailed": "Error al congelar, inténtelo de nuevo.",
				"steer.resumeFailed": "Error al reanudar, inténtelo de nuevo."
			},
			pt: {
				"family.title": "Tráfego de entrada",
				"family.busyEnter": "Comportamento do Enter em ocupado (gerenciado por este plugin)",
				"family.desc": "Com o agente ocupado, o Enter simples enfileira a mensagem em vez de interromper; para intervir, use os controles de congelar/interagir da área de entrada. Esse comportamento é assumido automaticamente por este plugin, nada a configurar.",
				"queue.count": "{n} mensagens na fila",
				"queue.edit": "Editar mensagem da fila",
				"queue.edit.unsupported": "Contém conteúdo não textual; a edição não é compatível",
				"queue.save": "Salvar mensagem da fila",
				"queue.cancelEdit": "Cancelar edição",
				"queue.remove": "Remover mensagem da fila",
				"queue.removeFailed": "Falha ao remover: a mensagem pode ter começado a ser enviada.",
				"queue.editFailed": "Falha ao editar: a mensagem pode ter começado a ser enviada.",
				"queue.editFailed.pulledBack": "Falha ao editar; o conteúdo voltou para a caixa de entrada, revise e envie novamente.",
				"steer.inflight": "{n} em inserção",
				"steer.now": "Interromper e enviar",
				"steer.now.aria": "Vermelho: interrompe a ação em execução e envia agora",
				"steer.now.unsupported": "A fila contém conteúdo não textual; a interrupção não é compatível",
				"steer.nowFailed": "Falha ao interromper, tente novamente.",
				"steer.next": "Enviar após a ação",
				"steer.next.aria": "Amarelo: insere depois que a ação atual terminar",
				"steer.nextFailed": "Falha ao enviar como aparte, tente novamente.",
				"steer.later": "Enfileirar para o próximo turno",
				"steer.later.aria": "Verde: enfileira; processado depois que todas as ações anteriores terminarem",
				"steer.revoke": "Retirar para a fila",
				"steer.revoke.aria": "Verde: cancela a inserção e enfileira para o próximo turno",
				"steer.revoke.unsupported": "Contém conteúdo não textual; a retirada não é compatível",
				"steer.revokeFailed": "Falha ao retirar para a fila, tente novamente.",
				"steer.moveUp": "Mover para cima",
				"steer.moveDown": "Mover para baixo",
				"steer.reorder.unsupported": "Contém conteúdo não textual; a reordenação não é compatível",
				"steer.reorderFailed": "Falha ao reordenar, tente novamente.",
				"steer.reorderStale": "A fila mudou; esta reordenação foi cancelada, tente novamente.",
				"steer.dragReorder": "Arraste para reordenar",
				"steer.pullBack": "Editar na caixa de entrada",
				"steer.pullBack.unsupported": "Contém conteúdo não textual; devolver à caixa de entrada não é compatível",
				"steer.pullBack.composerBusy": "A caixa de entrada já tem conteúdo; envie ou limpe antes de devolver",
				"steer.pullBackFailed": "Falha ao devolver à caixa de entrada, tente novamente.",
				"steer.badge.now": "interrompendo",
				"steer.badge.next": "aparte",
				"steer.badge.later": "na fila",
				"steer.unavailable.running": "O planejamento exige uma sessão em execução",
				"steer.clear": "Cancelar e limpar",
				"steer.clear.confirm": "Confirmar a limpeza?",
				"steer.clear.cancel": "Cancelar a limpeza",
				"steer.clear.aria": "Cancela a execução atual e limpa todas as mensagens da fila",
				"steer.clearFailed": "Falha ao cancelar e limpar, tente novamente.",
				"steer.freeze": "Congelar e enfileirar",
				"steer.resume": "Retomar e enfileirar",
				"steer.frozen": "Congelado: o turno atual termina e a fila pausa até a retomada",
				"steer.frozenInput": "Congelado: entrada pausada — enfileire abaixo",
				"steer.frozenAdd": "Enfileirar na fila congelada",
				"steer.frozenAdd.placeholder": "Congelado: digite uma instrução, Enter para enfileirar",
				"steer.frozenBadge": "congelado",
				"steer.freezeFailed": "Falha ao congelar, tente novamente.",
				"steer.resumeFailed": "Falha ao retomar, tente novamente."
			}
		};
		//#endregion
		//#region src/client/freeze-store.ts
		/** Session id → per-session freeze state. */
		const states = /* @__PURE__ */ new Map();
		const listeners = /* @__PURE__ */ new Set();
		/** Stable empty snapshot: `useSyncExternalStore` needs a reference-stable
		*  value for unset sessions so unchanged consumers never re-render. */
		const EMPTY = {
			frozen: false,
			pending: []
		};
		/** Minimal snapshot store (no runtime dependency, stable identity per mount). */
		const freezeStore = {
			/** Snapshot for one session; reference-stable until that session changes. */
			getSnapshot(sessionId) {
				return states.get(sessionId) ?? EMPTY;
			},
			subscribe(listener) {
				listeners.add(listener);
				return () => {
					listeners.delete(listener);
				};
			},
			/** Replace one session's state; unset sessions fall back to EMPTY. */
			set(sessionId, next) {
				if (next.frozen === false && next.pending.length === 0) states.delete(sessionId);
				else states.set(sessionId, next);
				emit();
			}
		};
		/** Append one queued message while frozen (new input lands in the detached queue). */
		function pushPending(sessionId, text, tier = "queue") {
			const cur = states.get(sessionId) ?? EMPTY;
			freezeStore.set(sessionId, {
				...cur,
				pending: [...cur.pending, {
					text,
					tier
				}]
			});
		}
		/**
		* Write a mutated pending list back, keeping the session's own `frozen` flag.
		*
		* The four mutators below used to hard-code `frozen: true`, which is wrong for
		* the one case that empties the list: removing the last pending entry left
		* `{ frozen: true, pending: [] }` behind — the banner stayed up forever while
		* new messages went straight through, a pure display residue (issue #5, defect
		* 2). `freezeStore.set` already deletes the session when `frozen === false` and
		* the list is empty, so deriving the flag here is all that is needed: the queue
		* emptying is what unfreezes, and an explicit freeze/resume still owns the flag
		* in every non-empty case.
		*/
		function writePending(sessionId, pending) {
			const cur = states.get(sessionId) ?? EMPTY;
			freezeStore.set(sessionId, {
				frozen: cur.frozen && pending.length > 0,
				pending
			});
		}
		/** Edit one detached queued message's text in place. */
		function updatePendingAt(sessionId, index, text) {
			const pending = states.get(sessionId)?.pending;
			if (pending === void 0) return;
			const entry = pending[index];
			if (entry === void 0) return;
			const next = [...pending];
			next[index] = {
				...entry,
				text
			};
			writePending(sessionId, next);
		}
		/** Change one detached queued message's planned insertion tier. */
		function setTierAt(sessionId, index, tier) {
			const pending = states.get(sessionId)?.pending;
			if (pending === void 0) return;
			const entry = pending[index];
			if (entry === void 0) return;
			const next = [...pending];
			next[index] = {
				...entry,
				tier
			};
			writePending(sessionId, next);
		}
		/** Remove one detached queued message. */
		function removePendingAt(sessionId, index) {
			const pending = states.get(sessionId)?.pending;
			if (pending === void 0) return;
			writePending(sessionId, pending.filter((_, i) => i !== index));
		}
		/** Move one detached queued message to a new position (reorder while frozen). */
		function movePending(sessionId, from, to) {
			if (from === to) return;
			const pending = states.get(sessionId)?.pending;
			if (pending === void 0) return;
			const next = [...pending];
			const [moved] = next.splice(from, 1);
			if (moved === void 0) return;
			next.splice(to, 0, moved);
			writePending(sessionId, next);
		}
		function emit() {
			for (const listener of listeners) listener();
		}
		//#endregion
		//#region src/client/queue-transactions.ts
		/**
		* Recoverable queue mutations.
		*
		* A queue mutation is a separate admission, never an atomic batch: the host
		* removes a row over one remote round-trip and accepts the re-send over
		* another. Between those two the message lives nowhere unless we put it
		* somewhere first — that is the whole point of this module.
		*
		* Invariants (each one has a test in `tests/queue-transactions.client.spec.tsx`
		* and `tests/queue-receipt-loss.client.spec.tsx`):
		*  1. The text and the ORIGINAL queue id reach the freeze store before the
		*     removal request leaves the process.
		*  2. Only an acknowledged send commits (`pending.shift()`); a failed send
		*     keeps the entry and surfaces `QUEUE_RESUME_PRESERVED`.
		*  3. `queue-item-not-found` means the agent already claimed the row: it is
		*     never replayed (that would duplicate a message the agent owns).
		*  4. A lost removal receipt is never guessed: the host is asked
		*     (`readQueueRow`) and an unreadable answer keeps the copy and refuses to
		*     resend (`QUEUE_REMOVAL_UNCONFIRMED`).
		*  5. One session runs one transaction at a time (`QUEUE_TRANSACTION_BUSY`).
		*  6. Non-text rows and duplicate ids are refused BEFORE any removal
		*     (`QUEUE_NON_TEXT_PRESERVED` / `QUEUE_DUPLICATE_ID`).
		*
		* Persistence (sessionStorage) is bound by `initRecoveryPersistence()`, called
		* once from `apply()` — never as a module-load side effect, so a second mount
		* of the client bundle cannot subscribe a second time or write a second copy.
		*/
		/** Mutation failure with a stable, greppable code (never a bare Error). */
		var QueueTransactionError = class extends Error {
			code;
			constructor(code, options) {
				super(code, options);
				this.name = "QueueTransactionError";
				this.code = code;
			}
		};
		/** Whether `error` — or anything on its cause chain — is that transaction code. */
		function isQueueTransactionCode(error, code) {
			let current = error;
			for (let depth = 0; depth < 8; depth += 1) {
				if (current instanceof QueueTransactionError && current.code === code) return true;
				current = current instanceof Error ? current.cause : void 0;
				if (current === void 0) return false;
			}
			return false;
		}
		const FALLBACK_BLOCK_REASON = "Detached messages are preserved. Resume them before sending new input.";
		/** Sessions with a transaction in flight. */
		const active = /* @__PURE__ */ new Set();
		/** `session\0row` pairs whose removal request is in flight. */
		const removalsInFlight = /* @__PURE__ */ new Set();
		/** session id → recovery copy, mirrored into sessionStorage. */
		const recoveries = /* @__PURE__ */ new Map();
		const RECOVERY_KEY = "dsh-input-traffic:rc2-recovery:v1";
		let persistenceBound = false;
		function persistRecoveries() {
			try {
				const value = Object.fromEntries(recoveries);
				globalThis.sessionStorage?.setItem(RECOVERY_KEY, JSON.stringify(value));
			} catch {}
		}
		/**
		* Restore the recovery copies and mirror later store writes into storage.
		* Idempotent: a second call is a no-op, so a re-mounted bundle cannot bind the
		* subscription twice.
		*/
		function initRecoveryPersistence() {
			if (persistenceBound) return;
			persistenceBound = true;
			try {
				const parsed = JSON.parse(globalThis.sessionStorage?.getItem(RECOVERY_KEY) ?? "{}");
				if (parsed !== null && typeof parsed === "object" && !Array.isArray(parsed)) for (const [sid, rows] of Object.entries(parsed)) {
					if (!Array.isArray(rows)) continue;
					if (rows.length === 0) continue;
					if (!rows.every((row) => row !== null && typeof row === "object" && typeof row.text === "string" && [
						"queue",
						"safe_point",
						"force"
					].includes(String(row.tier)))) continue;
					recoveries.set(sid, rows);
					freezeStore.set(sid, {
						frozen: true,
						pending: rows
					});
				}
			} catch {}
			freezeStore.subscribe(() => {
				let touched = false;
				for (const sid of [...recoveries.keys()]) {
					const state = freezeStore.getSnapshot(sid);
					if (!state.frozen) continue;
					recoveries.set(sid, state.pending.map((row) => ({ ...row })));
					touched = true;
				}
				if (touched) persistRecoveries();
			});
		}
		/** Whether one session currently holds an open transaction. */
		function isQueueTransactionActive(sid) {
			return active.has(sid);
		}
		/**
		* Write the recovery copy for one session and mirror it into the store.
		*
		* An empty list is an unfreeze, not "frozen with nothing pending": a bare
		* `{frozen: true, pending: []}` would leave the banner up forever after the
		* last row went away (issue #5, defect 2).
		*/
		function preserve(sid, pending, frozen = pending.length > 0) {
			if (pending.length === 0) recoveries.delete(sid);
			else recoveries.set(sid, pending.map((row) => ({ ...row })));
			persistRecoveries();
			freezeStore.set(sid, {
				frozen,
				pending
			});
		}
		/**
		* Run `work` as the session's single open transaction.
		* @param sid - owning session id.
		* @param work - the mutation to run.
		*/
		async function runQueueTransaction(sid, work) {
			if (active.has(sid)) throw new QueueTransactionError("QUEUE_TRANSACTION_BUSY");
			active.add(sid);
			try {
				return await work();
			} finally {
				active.delete(sid);
			}
		}
		function requireTexts(rows) {
			if (rows.some((row) => row.text === null)) throw new QueueTransactionError("QUEUE_NON_TEXT_PRESERVED");
			if (new Set(rows.map((row) => row.id)).size !== rows.length) throw new QueueTransactionError("QUEUE_DUPLICATE_ID");
		}
		/** `queue-item-not-found`: the agent claimed the row before our removal landed. */
		function isClaimed(error) {
			return error instanceof Error && /queue-item-not-found|already.*consum|already.*claim/i.test(error.message);
		}
		function block(port) {
			port.setComposerBlock?.(port.blockReason ?? FALLBACK_BLOCK_REASON);
		}
		function unblock(port) {
			port.setComposerBlock?.(void 0);
		}
		/**
		* Ask the host what became of every row whose removal receipt was lost.
		*
		* Only a durable removal keeps the copy: a row the host still lists must not
		* be re-sent (that duplicates it), and a claimed row is already the agent's.
		*/
		async function reconcileRemovals(sid, port) {
			const pending = [...freezeStore.getSnapshot(sid).pending];
			const ambiguous = pending.filter((row) => row.removalPending === true);
			if (ambiguous.length === 0) return;
			if (port.readQueueRow === void 0) throw new QueueTransactionError("QUEUE_REMOVAL_UNCONFIRMED");
			const states = /* @__PURE__ */ new Map();
			for (const row of ambiguous) {
				if (row.queueId === void 0) throw new QueueTransactionError("QUEUE_REMOVAL_UNCONFIRMED");
				try {
					states.set(row.queueId, await port.readQueueRow(row.queueId));
				} catch (error) {
					throw new QueueTransactionError("QUEUE_REMOVAL_UNCONFIRMED", { cause: error });
				}
			}
			preserve(sid, pending.flatMap((entry) => {
				if (entry.removalPending !== true) return [entry];
				return (entry.queueId === void 0 ? void 0 : states.get(entry.queueId)) === "removed" ? [{
					text: entry.text,
					tier: entry.tier
				}] : [];
			}));
		}
		/**
		* Keep a detached copy visible without turning the session frozen.
		*
		* `preserve` defaults to "frozen whenever something is pending", which is right
		* for an explicit freeze but wrong for the transient detach inside one
		* reorder / resend / interrupt: those transactions commit their own `finish()`,
		* and freezing them mid-flight raised the banner, wrote a recovery copy and
		* blocked the composer for a queue the user never asked to freeze.
		* @param sid - owning session id.
		* @param pending - rows the transaction currently holds.
		*/
		function keep(sid, pending) {
			const frozen = freezeStore.getSnapshot(sid).frozen;
			if (pending.length === 0 && !frozen) {
				preserve(sid, []);
				return;
			}
			preserve(sid, pending, frozen);
		}
		/** Release the composer a failed transaction blocked, unless a freeze owns it. */
		function releaseUnlessFrozen(sid, port) {
			if (!freezeStore.getSnapshot(sid).frozen) unblock(port);
		}
		/**
		* Persist one row and request its removal.
		* @returns true when the host acknowledged the removal, false when the row was
		*   already claimed (nothing to replay).
		*/
		async function remove(port, sid, row, tier = "queue") {
			const key = `${sid}\0${row.id}`;
			if (removalsInFlight.has(key)) throw new QueueTransactionError("QUEUE_TRANSACTION_BUSY");
			removalsInFlight.add(key);
			const entry = {
				text: row.text ?? "",
				tier,
				queueId: row.id,
				removalPending: true
			};
			const before = freezeStore.getSnapshot(sid).pending;
			const known = before.findIndex((candidate) => candidate.queueId === row.id);
			keep(sid, known >= 0 ? before.map((candidate, index) => index === known ? entry : candidate) : [...before, entry]);
			try {
				await port.updateQueue(row.id, { kind: "remove" });
				keep(sid, freezeStore.getSnapshot(sid).pending.map((candidate) => candidate.queueId === row.id ? {
					text: candidate.text,
					tier: candidate.tier
				} : candidate));
				return true;
			} catch (error) {
				if (isClaimed(error)) {
					keep(sid, freezeStore.getSnapshot(sid).pending.filter((candidate) => candidate.queueId !== row.id));
					return false;
				}
				try {
					await reconcileRemovals(sid, port);
				} catch {}
				throw error;
			} finally {
				removalsInFlight.delete(key);
			}
		}
		function finish(sid, port) {
			preserve(sid, []);
			freezeStore.set(sid, {
				frozen: false,
				pending: []
			});
			unblock(port);
		}
		/**
		* Detach every pending row, preserving each text under its original queue id.
		* @param sid - owning session id.
		* @param rows - every row to detach, in the order resume must replay them.
		* @param steeredIds - rows that were already steered (they resume as next-step).
		* @param port - session face the mutation runs against.
		*/
		async function freezeQueue(sid, rows, steeredIds, port) {
			return runQueueTransaction(sid, async () => {
				requireTexts(rows);
				if (freezeStore.getSnapshot(sid).frozen) return;
				block(port);
				preserve(sid, rows.map((row) => ({
					text: row.text ?? "",
					tier: steeredIds.has(row.id) ? "safe_point" : "queue",
					queueId: row.id,
					removalPending: true
				})), true);
				try {
					for (const row of rows) await remove(port, sid, row, steeredIds.has(row.id) ? "safe_point" : "queue");
					preserve(sid, freezeStore.getSnapshot(sid).pending, true);
					await port.stopNextTurn?.();
				} catch (error) {
					preserve(sid, freezeStore.getSnapshot(sid).pending, true);
					throw new QueueTransactionError("QUEUE_FREEZE_PARTIAL", { cause: error });
				}
			});
		}
		/**
		* Re-submit the preserved rows in FIFO order, committing only acknowledged sends.
		* @param sid - owning session id.
		* @param port - session face the mutation runs against.
		*/
		async function resumeQueue(sid, port) {
			return runQueueTransaction(sid, async () => {
				if (!freezeStore.getSnapshot(sid).frozen) return;
				block(port);
				let pending = [];
				try {
					await reconcileRemovals(sid, port);
					pending = [...freezeStore.getSnapshot(sid).pending];
					if (pending.length === 0) {
						finish(sid, port);
						return;
					}
					await port.resumeGuard?.();
					while (pending.length > 0) {
						const row = pending[0];
						if (row === void 0) break;
						if (row.tier === "force") await port.cancel();
						if (row.tier === "safe_point") {
							if (port.sendSteer === void 0) throw new QueueTransactionError("STEER_UNAVAILABLE");
							await port.sendSteer(row.text);
						} else await port.send(row.text);
						pending.shift();
						preserve(sid, pending);
					}
					finish(sid, port);
				} catch (error) {
					preserve(sid, pending.length > 0 ? pending : freezeStore.getSnapshot(sid).pending);
					if (isQueueTransactionCode(error, "QUEUE_REMOVAL_UNCONFIRMED")) throw error;
					throw new QueueTransactionError("QUEUE_RESUME_PRESERVED", { cause: error });
				}
			});
		}
		/**
		* Remove one row and re-send it as fresh input (the revoke / pull-back path).
		* @param sid - owning session id.
		* @param row - the row to move.
		* @param interrupt - cancel the running turn first.
		* @param port - session face the mutation runs against.
		*/
		async function resendRow(sid, row, interrupt, port) {
			return runQueueTransaction(sid, async () => {
				requireTexts([row]);
				if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError("QUEUE_RECOVERY_PENDING");
				if (interrupt) await port.cancel();
				block(port);
				if (!await remove(port, sid, row)) throw new QueueTransactionError("QUEUE_ROW_ALREADY_CLAIMED");
				try {
					await port.send(row.text ?? "");
					finish(sid, port);
				} catch (error) {
					releaseUnlessFrozen(sid, port);
					throw new QueueTransactionError("QUEUE_RESEND_PRESERVED", { cause: error });
				}
			});
		}
		/**
		* Rebuild the queue in a new order: remove every row, then re-send the texts
		* so the host's next-turn list matches. A claimed row stops the rebuild before
		* anything is re-sent, so the changed order never scrambles the queue.
		* @param sid - owning session id.
		* @param rows - the current rows, in their current order.
		* @param next - the same rows, in their new order.
		* @param port - session face the mutation runs against.
		* @param interrupt - cancel the running turn first.
		*/
		async function rebuildQueue(sid, rows, next, port, interrupt = false) {
			return runQueueTransaction(sid, async () => {
				requireTexts(rows);
				requireTexts(next);
				if (rows.length !== next.length || rows.some((row) => !next.some((candidate) => candidate.id === row.id))) throw new QueueTransactionError("QUEUE_REORDER_IDENTITIES_CHANGED");
				if (freezeStore.getSnapshot(sid).frozen) throw new QueueTransactionError("QUEUE_RECOVERY_PENDING");
				block(port);
				preserve(sid, []);
				try {
					if (interrupt) await port.cancel();
					for (const row of rows) if (!await remove(port, sid, row)) throw new QueueTransactionError("QUEUE_ROW_ALREADY_CLAIMED");
					const pending = next.map((row) => ({
						text: row.text ?? "",
						tier: "queue"
					}));
					preserve(sid, pending);
					while (pending.length > 0) {
						const row = pending[0];
						if (row === void 0) break;
						await port.send(row.text);
						pending.shift();
						preserve(sid, pending);
					}
					finish(sid, port);
				} catch (error) {
					releaseUnlessFrozen(sid, port);
					throw new QueueTransactionError("QUEUE_REORDER_PRESERVED", { cause: error });
				}
			});
		}
		//#endregion
		//#region \0dsh-css:src/client/steer-queue-dock.module.css.mjs
		const css$1 = ".KmDlZG_dock{box-sizing:border-box;width:min(calc(100% - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-side-clearance,16px) - var(--dsh-composer-dock-inset,8px) - var(--dsh-composer-dock-inset,8px)), calc(var(--dsh-chat-content-width,100%) - var(--dsh-composer-dock-inset,8px) - var(--dsh-composer-dock-inset,8px)));max-width:calc(var(--dsh-composer-card-max-width,var(--dsh-chat-content-width,100%)) - var(--dsh-composer-dock-inset,8px) - var(--dsh-composer-dock-inset,8px));padding:0 var(--dsh-composer-dock-inset,8px);flex:none;margin:0 auto}.KmDlZG_panel{background:var(--dsw-alias-bg-layer-1,#fffc);border:1px solid var(--dsw-alias-border-l2,#00000014);border-radius:10px;overflow:hidden}.KmDlZG_toolbar{border-bottom:1px solid var(--dsw-alias-border-l2,#0000000f);align-items:center;gap:8px;padding:4px 8px;display:flex}.KmDlZG_header{color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border:0;align-items:center;gap:6px;padding:2px 6px;font-size:12px;display:inline-flex}.KmDlZG_header:disabled{cursor:default}.KmDlZG_lead{color:var(--dsw-alias-label-tertiary,#9ca3af);display:inline-flex}.KmDlZG_count{font-weight:600}.KmDlZG_chevron{color:var(--dsw-alias-label-tertiary,#9ca3af);display:inline-flex}.KmDlZG_toolbarActions{margin-left:auto}.KmDlZG_clear{color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border:1px solid #0000;border-radius:6px;align-items:center;gap:4px;padding:3px 8px;font-size:12px;display:inline-flex}.KmDlZG_freeze{border:1px solid var(--dsw-alias-border-l3,#0000001f);color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border-radius:6px;align-items:center;gap:4px;padding:3px 8px;font-size:12px;display:inline-flex}.KmDlZG_freeze[aria-pressed=true]{border-color:var(--dsw-alias-state-success-primary,#30a46c);color:var(--dsw-alias-state-success-primary,#30a46c)}.KmDlZG_freeze:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#0000000a)}.KmDlZG_freeze:disabled{opacity:.5;cursor:default}.KmDlZG_frozenBanner{border-bottom:1px solid var(--dsw-alias-border-l2,#0000000f);background:color-mix(in srgb, var(--dsw-alias-state-success-primary,#30a46c) 8%, transparent);color:var(--dsw-alias-state-success-primary,#30a46c);padding:4px 10px;font-size:12px}.KmDlZG_frozenList{margin:0;padding:4px;list-style:none}.KmDlZG_frozenRow{border-radius:6px;align-items:center;gap:8px;padding:4px 6px;display:flex}.KmDlZG_frozenMark{color:var(--dsw-alias-label-tertiary,#9ca3af);flex:none;margin-left:auto;font-size:11px}.KmDlZG_frozenAdd{border-top:1px solid var(--dsw-alias-border-l2,#0000000f);align-items:center;gap:6px;padding:4px 6px 6px;display:flex}.KmDlZG_frozenAddInput{border:1px solid var(--dsw-alias-border-l2,#00000014);min-width:0;color:inherit;font:inherit;background:0 0;border-radius:6px;flex:1;padding:4px 8px;font-size:12px}.KmDlZG_frozenAddInput:focus{border-color:var(--dsw-alias-interactive-border-focus,#3b82f6);outline:none}.KmDlZG_clear:hover:not(:disabled){border-color:var(--dsw-alias-border-l3,#0000001f);background:var(--dsw-alias-interactive-bg-hover,#0000000a)}.KmDlZG_clear:disabled{opacity:.5;cursor:default}.KmDlZG_clearConfirm{border-color:var(--dsw-alias-state-error-primary,#e5484d);color:var(--dsw-alias-state-error-primary,#e5484d)}.KmDlZG_clearConfirm:hover:not(:disabled){border-color:var(--dsw-alias-state-error-primary,#e5484d);background:color-mix(in srgb, var(--dsw-alias-state-error-primary,#e5484d) 8%, transparent)}.KmDlZG_clearCancel{color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;background:0 0;border:1px solid #0000;border-radius:6px;align-items:center;gap:4px;padding:3px 8px;font-size:12px;display:inline-flex}.KmDlZG_clearCancel:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#0000000a)}.KmDlZG_clearLabel{font-size:12px}.KmDlZG_list{margin:0;padding:4px;list-style:none}.KmDlZG_row{border-radius:6px;align-items:center;gap:8px;padding:4px 6px;display:flex}.KmDlZG_row[draggable=true]{cursor:grab}.KmDlZG_row[draggable=true]:active{cursor:grabbing}.KmDlZG_rowDragOver{outline:2px dashed var(--dsw-alias-border-l4,#00000040);outline-offset:-2px;background:var(--dsw-alias-interactive-bg-hover,#0000000d)}.KmDlZG_row:hover{background:var(--dsw-alias-interactive-bg-hover,#00000008)}.KmDlZG_row[data-editing]{align-items:flex-start}.KmDlZG_preview{text-overflow:ellipsis;white-space:nowrap;min-width:0;color:var(--dsw-alias-label-primary,#1f2937);flex:1;font-size:13px;overflow:hidden}.KmDlZG_badge{white-space:nowrap;border-radius:999px;flex:none;align-items:center;gap:4px;padding:1px 6px;font-size:11px;line-height:16px;display:inline-flex}.KmDlZG_badgeLabel{color:inherit}.KmDlZG_badgeNow{color:var(--dsw-alias-state-error-primary,#e5484d);background:color-mix(in srgb, var(--dsw-alias-state-error-primary,#e5484d) 10%, transparent)}.KmDlZG_badgeNext{color:var(--dsw-alias-state-warn-primary,#e8a33d);background:color-mix(in srgb, var(--dsw-alias-state-warn-primary,#e8a33d) 12%, transparent)}.KmDlZG_badgeLater{color:var(--dsw-alias-state-success-primary,#30a46c);background:color-mix(in srgb, var(--dsw-alias-state-success-primary,#30a46c) 12%, transparent)}.KmDlZG_badgeNow .KmDlZG_dot{background:var(--dsw-alias-state-error-primary,#e5484d)}.KmDlZG_badgeNext .KmDlZG_dot{background:var(--dsw-alias-state-warn-primary,#e8a33d)}.KmDlZG_badgeLater .KmDlZG_dot{background:var(--dsw-alias-state-success-primary,#30a46c)}.KmDlZG_steeringList{margin:0;padding:0 4px 4px;list-style:none}.KmDlZG_steeringList .KmDlZG_row{opacity:.85}.KmDlZG_editor{border:1px solid var(--dsw-alias-border-l3,#00000026);background:var(--dsw-alias-bg-layer-2,#fff);resize:none;border-radius:6px;flex:1;min-width:0;max-height:160px;padding:4px 6px;font-size:13px;line-height:20px;overflow-y:auto}.KmDlZG_actions{align-items:center;gap:2px;display:inline-flex}.KmDlZG_action{width:24px;height:24px;color:var(--dsw-alias-label-tertiary,#9ca3af);cursor:pointer;background:0 0;border:0;border-radius:6px;justify-content:center;align-items:center;display:inline-flex}.KmDlZG_action:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#0000000d);color:var(--dsw-alias-label-primary,#1f2937)}.KmDlZG_action:disabled{opacity:.4;cursor:default}.KmDlZG_plan{border-left:1px solid var(--dsw-alias-border-l2,#00000014);align-items:center;gap:2px;margin-left:4px;padding-left:6px;display:inline-flex}.KmDlZG_tier{cursor:pointer;background:0 0;border:1px solid #0000;border-radius:6px;justify-content:center;align-items:center;width:20px;height:20px;padding:0;display:inline-flex}.KmDlZG_tier:hover:not(:disabled){border-color:var(--dsw-alias-border-l4,#0003)}.KmDlZG_tier:disabled{cursor:default}.KmDlZG_tierNow{background:#e5484d1f;border-color:#e5484d}.KmDlZG_tierNext{background:#e8a33d1f;border-color:#e8a33d}.KmDlZG_tierLater{border-color:var(--dsw-alias-state-success-primary,#30a46c);background:color-mix(in srgb, var(--dsw-alias-state-success-primary,#30a46c) 12%, transparent)}.KmDlZG_dot{border-radius:50%;width:10px;height:10px}.KmDlZG_tierNow .KmDlZG_dot{background:#e5484d}.KmDlZG_tierNext .KmDlZG_dot{background:#e8a33d}.KmDlZG_tierLater .KmDlZG_dot{background:#30a46c}";
		const tagId$1 = "dsh-input-traffic/steer-queue-dock.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId$1) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-input-traffic";
			tag.dataset.pluginCss = tagId$1;
			tag.textContent = css$1;
			document.head.appendChild(tag);
		}
		var steer_queue_dock_module_css_default = {
			"action": "KmDlZG_action",
			"actions": "KmDlZG_actions",
			"badge": "KmDlZG_badge",
			"badgeLabel": "KmDlZG_badgeLabel",
			"badgeLater": "KmDlZG_badgeLater",
			"badgeNext": "KmDlZG_badgeNext",
			"badgeNow": "KmDlZG_badgeNow",
			"chevron": "KmDlZG_chevron",
			"clear": "KmDlZG_clear",
			"clearCancel": "KmDlZG_clearCancel",
			"clearConfirm": "KmDlZG_clearConfirm",
			"clearLabel": "KmDlZG_clearLabel",
			"count": "KmDlZG_count",
			"dock": "KmDlZG_dock",
			"dot": "KmDlZG_dot",
			"editor": "KmDlZG_editor",
			"freeze": "KmDlZG_freeze",
			"frozenAdd": "KmDlZG_frozenAdd",
			"frozenAddInput": "KmDlZG_frozenAddInput",
			"frozenBanner": "KmDlZG_frozenBanner",
			"frozenList": "KmDlZG_frozenList",
			"frozenMark": "KmDlZG_frozenMark",
			"frozenRow": "KmDlZG_frozenRow",
			"header": "KmDlZG_header",
			"lead": "KmDlZG_lead",
			"list": "KmDlZG_list",
			"panel": "KmDlZG_panel",
			"plan": "KmDlZG_plan",
			"preview": "KmDlZG_preview",
			"row": "KmDlZG_row",
			"rowDragOver": "KmDlZG_rowDragOver",
			"steeringList": "KmDlZG_steeringList",
			"tier": "KmDlZG_tier",
			"tierLater": "KmDlZG_tierLater",
			"tierNext": "KmDlZG_tierNext",
			"tierNow": "KmDlZG_tierNow",
			"toolbar": "KmDlZG_toolbar",
			"toolbarActions": "KmDlZG_toolbarActions"
		};
		//#endregion
		//#region src/client/steer-queue-dock.tsx
		/**
		* Three-tier steering queue dock: the shadowing replacement for the official
		* `conversation.input.dock` entry (same cell id `queue`, priority -1, so the
		* lower priority wins and the official QueueDock never renders while this
		* plugin is mounted).
		*
		* Every queued row carries three planning buttons:
		* - green (later, the default state): the row already queues for the next
		*   turn —plain Enter keeps feeding rows here; pressing green on a row that
		*   was already steered (yellow) revokes the insertion and pulls it back to
		*   later (the yellow flow is reversible);
		* - yellow (next): strict-steer the row into the running turn, consumed at
		*   the next step boundary (after the current action finishes);
		* - red (now): interrupt the running turn and make that single row the next
		*   input. Every other pending row leaves the queue first and comes back
		*   afterwards in its original order as a plain queued (green) row — the
		*   re-sent target is then the only pending row, hence the one the woken
		*   driver claims. A cancelled turn has no next step left for a yellow row to
		*   steer into, so falling back to green is the correct outcome. Every touched
		*   row must be pure text: the re-send path only carries text (a durable file
		*   reference has no way back into `prompt`).
		*
		* The toolbar also exposes a queue-level "cancel and clear" that stops the
		* current run and removes every queued row, plus a session-level
		* freeze/resume toggle for the peak-hour scenario: freeze stops the current
		* run while preserving the queue (keepInbox), resume re-arms the driver by
		* re-sending the first queued row so the preserved work continues.
		*/
		/**
		* Suppress the OFFICIAL queue dock entirely: our shadowing entry owns the
		* `queue` cell, so the official dock is only ever mounted as a crash fallback
		* — and its per-row 插话发送 duplicates our yellow tier.
		*
		* Two rules, deliberately:
		*  1. `[data-queue-dock]` — the host's own attribute on the dock's root
		*     (`QueueDock.tsx`: `jsx('div', { className: css.dock, 'data-queue-dock': '' })`).
		*     Hash-free and locale-free, so it survives a host rebuild. This is the rule
		*     that has to work.
		*  2. `[class*="_7yHdaG_dock"]` — the old css-module hash. Kept only for hosts
		*     that predate the attribute; on the current build it matches nothing
		*     (measured: 0 occurrences of `_7yHdaG` in the 0.2.2-rc.3 `app.asar`, which
		*     rehashed the module to `F07MqG`). That is exactly the defect issue #5
		*     reported — the single-rule version was dead on arrival here, so the
		*     official dock was never hidden and its per-row steer duplicated ours.
		*
		* Class-based matching stays narrow on purpose: `[class*="_dock"]` alone would
		* also catch `GRgSLq_dock` / `Gc24Bq_dock` / `n75qPq_dock` (other host docks).
		* The aria-label net the old comment promised is NOT usable — the official steer
		* button and our own yellow tier render the same 插话发送 label, so an attribute
		* rule on it would hide our own button too.
		*/
		const HIDE_OFFICIAL_QUEUE_CSS = "[data-queue-dock]{display:none!important}[class*=\"_7yHdaG_dock\"]{display:none!important}";
		const HIDE_OFFICIAL_QUEUE_SELECTOR = "style[data-plugin-css=\"dsh-input-traffic/hide-official-steer\"]";
		if (typeof document !== "undefined" && document.querySelector(HIDE_OFFICIAL_QUEUE_SELECTOR) === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-input-traffic";
			tag.dataset.pluginCss = "dsh-input-traffic/hide-official-steer";
			tag.textContent = HIDE_OFFICIAL_QUEUE_CSS;
			document.head.appendChild(tag);
		}
		/**
		* Drop the hide rule (entry option `officialDockFallback`): the official dock
		* then stays available whenever this plugin's dock does not mount.
		*/
		function showOfficialQueueDock() {
			if (typeof document !== "undefined") document.querySelector(HIDE_OFFICIAL_QUEUE_SELECTOR)?.remove();
		}
		/** Busy marker for a whole-queue rebuild (reorder); locks every row action. */
		const REORDER_MARK = "__reorder__";
		/**
		* localStorage key for the MANUAL collapse state. Deliberately versioned v2:
		* v1 was also written by an auto-collapse (empty-queue) path, so a stored v1
		* value is not necessarily a user decision and must not shadow the new
		* expanded-by-default layout.
		*/
		const COLLAPSE_KEY = "dsh-input-traffic:collapsed:v2";
		/**
		* Project the tier badge of one inbox row from its placement. Pure so the
		* row rendering and its tests share one truth.
		* @param placement - the inbox projection placement.
		* @returns the tier badge, or null for non-visible context rows.
		*/
		function badgeFor(placement) {
			if (placement === "steering") return "next";
			if (placement === "queued") return "later";
			return null;
		}
		/**
		* Whether one `next-step` inbox row is a steer the person typed, rather than
		* context some producer injected into the same band.
		*
		* The host merges two different things into `next-step`:
		* - a human steer — `source.kind === 'user'` (the web controller stamps it with
		*   an `rpcId`), the yellow tier this dock exists to plan;
		* - model-facing context pushed by a service or plugin with its own
		*   `source.kind` — the host's own `user-approval` / `policy` / `time-context`
		*   notices, and third-party notes such as perm-gate's block opinion.
		*
		* Only the first is an input the person still owns. Drawing the second as a
		* planned message put host notices (“The approval policy changed…”) into the
		* waiting area with edit / reorder / resend affordances that cannot work on
		* them, and competed with the user's own queue for attention.
		*
		* Lenient on purpose: a row with no `source` at all (local fixtures, older
		* hosts) stays visible, so nothing legitimately queued can disappear.
		* @param row - one `next-step` inbox row.
		* @returns true when the row is a human steer.
		*/
		function isHumanSteer(row) {
			const kind = row.source?.kind;
			return kind === void 0 || kind === "user";
		}
		/**
		* Auto-grow one edit textarea to its content. The CSS max-height caps the
		* growth; beyond it the textarea scrolls internally. Height is reset first so
		* shrink (deleting lines) also tracks the content.
		* @param el - the textarea to resize in place.
		*/
		function resizeEditor(el) {
			el.style.height = "auto";
			el.style.height = `${el.scrollHeight}px`;
		}
		/**
		* Concatenate a queued row's text blocks; null when the row carries anything
		* non-text (attachments) or no content — mirrors the host queue dock's own
		* helper (ui-conversation client.js `textOf`). Wire rows do NOT carry a
		* `.text` field; the text lives in `content` blocks.
		*/
		function textOf(content) {
			if (content === void 0 || content.length === 0) return null;
			if (!content.every((block) => block.type === "text")) return null;
			const joined = content.map((block) => block.text ?? "").join("");
			return joined === "" ? null : joined;
		}
		/**
		* Whether one inbox row is already painted in the conversation body as the
		* host's own submission echo.
		*
		* The host merges one message into two renderers: the chat view paints every
		* local submission echo whose placement is not `queued`, while this dock reads
		* the `inbox` projection. During the window between a submission and its
		* observation, a `transcript`/`steering` echo and its inbox row describe the
		* same message, and listing both made a rewind + resend look sent and queued at
		* once (issue #9). The official `QueueDock` resolves this the same way, by
		* `source.rpcId`.
		*
		* `queued` echoes are deliberately NOT matched: the dock is their only home,
		* and the host admits that row into `next-turn` before retiring the echo.
		* @param row - one inbox row from either band.
		* @param echoed - requestIds of the echoes the conversation body is painting.
		* @returns true when the conversation body owns this message, so the dock must
		* not draw it a second time.
		*/
		function isEchoedInChat(row, echoed) {
			const source = row.source;
			if (source?.kind !== "user" || source.rpcId === void 0) return false;
			return echoed.has(source.rpcId);
		}
		/** Stable empty echo list: hosts without `pendingSubmissions` must not churn a memo. */
		const NO_ECHOES = [];
		/**
		* Queue strip with three-tier planning: one item renders directly; multiple
		* items default to a collapsible count header; an empty queue renders nothing.
		*/
		function SteerQueueDock({ sessionId, useSession, useProjection, input, updateQueue, readQueueRow, cancel, send, setDraft, setComposerBlock, notify, t }) {
			const port = {
				updateQueue,
				readQueueRow,
				cancel,
				send,
				setComposerBlock
			};
			const inbox = useProjection("inbox");
			const submissionEchoes = useSession((s) => s.pendingSubmissions) ?? NO_ECHOES;
			const echoedInChat = (0, react.useMemo)(() => {
				const echoed = /* @__PURE__ */ new Set();
				for (const echo of submissionEchoes) if (echo.placement !== "queued") echoed.add(echo.requestId);
				return echoed;
			}, [submissionEchoes]);
			const queue = (0, react.useMemo)(() => (inbox?.["next-turn"] ?? []).filter((row) => !isEchoedInChat(row, echoedInChat)).map((row) => ({
				...row,
				text: textOf(row.content) ?? row.text ?? null
			})), [inbox, echoedInChat]);
			const steering = (0, react.useMemo)(() => (inbox?.["next-step"] ?? []).filter((row) => isHumanSteer(row) && !isEchoedInChat(row, echoedInChat)).map((row) => ({
				...row,
				text: textOf(row.content) ?? row.text ?? null
			})), [inbox, echoedInChat]);
			const running = useSession((s) => s.running);
			const queueMutable = useSession((s) => s.subagent === null || s.subagent.address.mode === "continuable");
			const [editing, setEditing] = (0, react.useState)(null);
			const [busy, setBusy] = (0, react.useState)(null);
			const [clearing, setClearing] = (0, react.useState)(false);
			const [confirmClear, setConfirmClear] = (0, react.useState)(false);
			const confirmTimer = (0, react.useRef)(null);
			const dragIndex = (0, react.useRef)(null);
			const [dragOver, setDragOver] = (0, react.useState)(null);
			const [collapsed, setCollapsed] = (0, react.useState)(() => {
				try {
					const v = localStorage.getItem(COLLAPSE_KEY);
					return v === null ? false : v === "1";
				} catch {
					return false;
				}
			});
			const { frozen, pending: frozenPending } = (0, react.useSyncExternalStore)(freezeStore.subscribe, () => freezeStore.getSnapshot(sessionId ?? ""));
			const sid = sessionId ?? "";
			const listId = (0, react.useId)();
			const editorRef = (0, react.useRef)(null);
			const [frozenDraft, setFrozenDraft] = (0, react.useState)("");
			(0, react.useEffect)(() => {
				if (editing !== null && !editing.id.startsWith("frozen:") && (!queueMutable || !queue.some((row) => row.id === editing.id))) setEditing(null);
			}, [
				editing,
				queue,
				queueMutable
			]);
			const collapseTouched = (0, react.useRef)(false);
			(0, react.useEffect)(() => {
				if (!collapseTouched.current) return;
				try {
					localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
				} catch {}
			}, [collapsed]);
			(0, react.useEffect)(() => () => {
				if (confirmTimer.current !== null) clearTimeout(confirmTimer.current);
			}, []);
			const editingId = editing?.id;
			(0, react.useEffect)(() => {
				if (editingId === void 0) return;
				const el = editorRef.current;
				if (el !== null) resizeEditor(el);
			}, [editingId]);
			if (queue.length === 0 && steering.length === 0 && !running && !frozen) return null;
			const interactionActive = queueMutable && (editing !== null || busy !== null || clearing);
			const expanded = !collapsed || interactionActive;
			const listVisible = queue.length === 1 || expanded;
			const planDisabled = !queueMutable || !running || frozen;
			const nothingPending = queue.length === 0 && steering.length === 0;
			const reorderUnsupported = queue.some((row) => row.text === null);
			const interruptUnsupported = reorderUnsupported || steering.some((row) => row.text === null);
			const applyAction = async (itemId, action, failure) => {
				setBusy(itemId);
				try {
					await runQueueTransaction(sid, () => updateQueue(itemId, action));
					return true;
				} catch {
					notify("error", failure);
					return false;
				} finally {
					setBusy((current) => current === itemId ? null : current);
				}
			};
			const saveEdit = async () => {
				if (editing === null || typeof editing.text !== "string" || editing.text.trim() === "") return;
				const itemId = editing.id;
				const text = editing.text;
				setBusy(itemId);
				try {
					await runQueueTransaction(sid, () => updateQueue(itemId, {
						kind: "edit",
						content: [{
							type: "text",
							text
						}]
					}));
					setEditing(null);
				} catch {
					if (input.draft.trim() === "") {
						setDraft(text);
						setEditing(null);
						notify("error", t("queue.editFailed.pulledBack"));
					} else notify("error", t("queue.editFailed"));
				} finally {
					setBusy((current) => current === itemId ? null : current);
				}
			};
			/**
			* Interrupt the running turn and make ONE row the next input; every other
			* pending row falls back to a plain queued (green) row in its original
			* order.
			*
			* The host only ever wakes a turn through `followup`, which appends to the
			* TAIL of next-turn, and the woken driver claims the HEAD. So "submit this
			* row now" has to be built as: interrupt first (the aborted driver parks the
			* queue and claims nothing while it quiesces), take every other row out,
			* re-send this one — it is then the only pending row, hence the head — and
			* finally put the others back in order.
			* @param row - the row to submit, already known to carry pure text.
			*/
			const interruptRow = async (row) => {
				setBusy(row.id);
				try {
					const rows = [...queue, ...steering];
					const next = [row, ...rows.filter((candidate) => candidate.id !== row.id)];
					await rebuildQueue(sid, rows, next, port, true);
				} catch {
					notify("error", t("steer.nowFailed"));
				} finally {
					setBusy((current) => current === row.id ? null : current);
				}
			};
			const steerRow = async (row, tier) => {
				if (tier === "now") {
					if (row.text === null || interruptUnsupported) {
						notify("error", t("steer.now.unsupported"));
						return;
					}
					await interruptRow({
						id: row.id,
						text: row.text
					});
					return;
				}
				setBusy(row.id);
				try {
					await runQueueTransaction(sid, () => updateQueue(row.id, { kind: "steer" }));
				} catch {
					notify("error", t("steer.nextFailed"));
				} finally {
					setBusy((current) => current === row.id ? null : current);
				}
			};
			/**
			* Revoke a steered (yellow) or interrupting (red) row back to later: remove
			* the admitted row and re-send its text as a queued follow-up, so it lands
			* in next-turn again (the yellow flow is reversible).
			*/
			const revokeToLater = async (row) => {
				if (row.text === null) return;
				setBusy(row.id);
				try {
					await resendRow(sid, {
						id: row.id,
						text: row.text
					}, false, port);
				} catch {
					notify("error", t("steer.revokeFailed"));
				} finally {
					setBusy((current) => current === row.id ? null : current);
				}
			};
			/**
			* Rebuild the queue in a new order: remove every queued row, then re-send
			* the texts sequentially so the agent's next-turn list matches the new
			* order. Concurrency protection (dsh-queue-plus parity): if a remove fails
			* with queue-item-not-found, the agent already claimed that row — the
			* rebuild stops immediately and nothing is re-sent, so the changed queue
			* is never scrambled.
			*/
			const rebuildQueue$1 = async (rows, next) => {
				setBusy(REORDER_MARK);
				try {
					await rebuildQueue(sid, rows, next, port);
				} catch (error) {
					notify("error", t(isQueueTransactionCode(error, "QUEUE_ROW_ALREADY_CLAIMED") ? "steer.reorderStale" : "steer.reorderFailed"));
				} finally {
					setBusy(null);
				}
			};
			/**
			* Move one queued row up/down in the FIFO order (arrow buttons).
			*/
			const reorder = async (rowId, delta) => {
				const rows = queue;
				const index = rows.findIndex((row) => row.id === rowId);
				const target = index + delta;
				if (index < 0 || target < 0 || target >= rows.length) return;
				const next = [...rows];
				const swapped = next[index];
				next[index] = next[target];
				next[target] = swapped;
				if (next.some((row) => row.text === null)) {
					notify("error", t("steer.reorder.unsupported"));
					return;
				}
				await rebuildQueue$1(rows, next);
			};
			/**
			* Move one row to an absolute position (drag-and-drop drop handler).
			*/
			const reorderTo = async (fromIndex, toIndex) => {
				if (fromIndex === toIndex) return;
				const rows = queue;
				if (rows[fromIndex] === void 0 || rows[toIndex] === void 0) return;
				const next = [...rows];
				const [moved] = next.splice(fromIndex, 1);
				if (moved === void 0) return;
				next.splice(toIndex, 0, moved);
				if (next.some((row) => row.text === null)) {
					notify("error", t("steer.reorder.unsupported"));
					return;
				}
				await rebuildQueue$1(rows, next);
			};
			/** Arm or execute the two-step clear confirmation. */
			const armClear = () => {
				if (confirmClear) {
					if (confirmTimer.current !== null) clearTimeout(confirmTimer.current);
					setConfirmClear(false);
					clearAll();
					return;
				}
				setConfirmClear(true);
				if (confirmTimer.current !== null) clearTimeout(confirmTimer.current);
				confirmTimer.current = setTimeout(() => setConfirmClear(false), 3e3);
			};
			/** Abort the armed clear confirmation (the explicit cancel button). */
			const cancelClear = () => {
				if (confirmTimer.current !== null) clearTimeout(confirmTimer.current);
				setConfirmClear(false);
			};
			/** Save an in-place edit of one detached (frozen) queued message. */
			const saveFrozenEdit = async (index) => {
				if (editing === null) return;
				const text = editing.text.trim();
				if (text === "") {
					setEditing(null);
					return;
				}
				if (isQueueTransactionActive(sid)) return;
				updatePendingAt(sid, index, text);
				setEditing(null);
			};
			/**
			* Enqueue one new instruction onto the tail of the detached (frozen) queue.
			*
			* Freezing empties BOTH host bands and blocks the composer, so this
			* plugin-owned input is the only way to keep accumulating instructions while
			* paused (issue #8). The entry lands as `tier: 'queue'` — resume then replays
			* it through the same `send()` path a pre-freeze green row takes, so the two
			* are indistinguishable afterwards. Appending at the tail is deliberate:
			* "jump ahead of the rest" is the existing `movePending` affordance.
			*/
			const appendFrozen = () => {
				const text = frozenDraft.trim();
				if (text === "") return;
				if (isQueueTransactionActive(sid)) return;
				pushPending(sid, text, "queue");
				setFrozenDraft("");
			};
			const clearAll = async () => {
				if (isQueueTransactionActive(sid)) return;
				setClearing(true);
				const pending = [...queue, ...steering];
				try {
					await runQueueTransaction(sid, async () => {
						await cancel();
						for (const row of pending) try {
							await updateQueue(row.id, { kind: "remove" });
						} catch (error) {
							if (!isQueueTransactionCode(error, "QUEUE_ROW_ALREADY_CLAIMED") && !(error instanceof Error && error.message.includes("queue-item-not-found"))) throw error;
						}
					});
				} catch {
					notify("error", t("steer.clearFailed"));
				} finally {
					setClearing(false);
				}
			};
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
				className: steer_queue_dock_module_css_default.dock,
				"data-steer-dock": "",
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
					className: steer_queue_dock_module_css_default.panel,
					children: [
						/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: steer_queue_dock_module_css_default.toolbar,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
								type: "button",
								className: steer_queue_dock_module_css_default.header,
								"aria-controls": listId,
								"aria-expanded": expanded,
								disabled: queue.length <= 1 || interactionActive,
								onClick: () => {
									collapseTouched.current = true;
									setCollapsed((value) => !value);
								},
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.lead,
										"aria-hidden": true,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconQueueOutlineMedium, {})
									}),
									queue.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.count,
										children: t("queue.count", { n: queue.length })
									}),
									queue.length > 1 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.chevron,
										"aria-hidden": true,
										children: expanded ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineMedium, {}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronUpOutlineMedium, {})
									})
								]
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
								className: steer_queue_dock_module_css_default.toolbarActions,
								children: [confirmClear && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: steer_queue_dock_module_css_default.clearCancel,
									"aria-label": t("steer.clear.cancel"),
									disabled: clearing || busy !== null || nothingPending,
									onClick: cancelClear,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.clearLabel,
										children: t("steer.clear.cancel")
									})
								}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
									label: confirmClear ? t("steer.clear.confirm") : t("steer.clear"),
									side: "top",
									delayMs: 500,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("button", {
										type: "button",
										className: `${steer_queue_dock_module_css_default.clear} ${confirmClear ? steer_queue_dock_module_css_default.clearConfirm : ""}`,
										"aria-label": confirmClear ? t("steer.clear.confirm") : t("steer.clear"),
										disabled: clearing || busy !== null || nothingPending,
										onClick: armClear,
										children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineMedium, { size: 14 }), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: steer_queue_dock_module_css_default.clearLabel,
											children: confirmClear ? t("steer.clear.confirm") : t("steer.clear")
										})]
									})
								})]
							})]
						}),
						frozen && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
							className: steer_queue_dock_module_css_default.frozenBanner,
							role: "status",
							children: t("steer.frozen")
						}),
						frozen && frozenPending.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
							className: steer_queue_dock_module_css_default.frozenList,
							"data-testid": "frozen-list",
							children: frozenPending.map((entry, i) => {
								const editingFrozen = editing?.id === `frozen:${i}`;
								const text = entry.text;
								return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
									className: `${steer_queue_dock_module_css_default.frozenRow} ${dragOver === i && frozen ? steer_queue_dock_module_css_default.rowDragOver : ""}`,
									"data-tier": entry.tier === "force" ? "now" : entry.tier === "safe_point" ? "next" : "later",
									"data-editing": editingFrozen ? "" : void 0,
									draggable: !editingFrozen,
									title: !editingFrozen ? t("steer.dragReorder") : void 0,
									onDragStart: (event) => {
										if (editingFrozen) return;
										dragIndex.current = i;
										event.dataTransfer.effectAllowed = "move";
										event.dataTransfer.setData("text/plain", String(i));
									},
									onDragOver: (event) => {
										if (dragIndex.current === null) return;
										event.preventDefault();
										setDragOver(i);
									},
									onDrop: (event) => {
										event.preventDefault();
										const from = dragIndex.current;
										dragIndex.current = null;
										setDragOver(null);
										if (from !== null && !isQueueTransactionActive(sid)) movePending(sid, from, i);
									},
									onDragEnd: () => {
										dragIndex.current = null;
										setDragOver(null);
									},
									children: [
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: steer_queue_dock_module_css_default.lead,
											"aria-hidden": true,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconQueueOutlineMedium, {})
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SteerBadge, {
											tier: entry.tier === "force" ? "now" : entry.tier === "safe_point" ? "next" : "later",
											t
										}),
										editingFrozen ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
											ref: editorRef,
											autoFocus: true,
											className: steer_queue_dock_module_css_default.editor,
											"aria-label": t("queue.edit"),
											rows: 1,
											value: editing?.text ?? text,
											onChange: (event) => {
												setEditing({
													id: `frozen:${i}`,
													text: event.currentTarget.value
												});
											},
											onInput: (event) => {
												resizeEditor(event.currentTarget);
											},
											onKeyDown: (event) => {
												if (event.key === "Escape") {
													setEditing(null);
													return;
												}
												if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
													event.preventDefault();
													saveFrozenEdit(i);
												}
											}
										}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: steer_queue_dock_module_css_default.preview,
											children: text
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
											className: steer_queue_dock_module_css_default.actions,
											children: editingFrozen ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("queue.save"),
												side: "bottom",
												delayMs: 500,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("queue.save"),
													disabled: editing === null || editing.text.trim() === "",
													onClick: () => {
														saveFrozenEdit(i);
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineMedium, { size: 14 })
												})
											}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("queue.cancelEdit"),
												side: "bottom",
												delayMs: 500,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("queue.cancelEdit"),
													onClick: () => {
														setEditing(null);
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineMedium, { size: 14 })
												})
											})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
													label: t("steer.moveUp"),
													side: "bottom",
													delayMs: 500,
													disabled: i === 0,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: steer_queue_dock_module_css_default.action,
														"aria-label": t("steer.moveUp"),
														disabled: i === 0,
														onClick: () => {
															if (!isQueueTransactionActive(sid)) movePending(sid, i, i - 1);
														},
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronUpOutlineMedium, {})
													})
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
													label: t("steer.moveDown"),
													side: "bottom",
													delayMs: 500,
													disabled: i === frozenPending.length - 1,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: steer_queue_dock_module_css_default.action,
														"aria-label": t("steer.moveDown"),
														disabled: i === frozenPending.length - 1,
														onClick: () => {
															if (!isQueueTransactionActive(sid)) movePending(sid, i, i + 1);
														},
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineMedium, {})
													})
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
													label: t("queue.edit"),
													side: "bottom",
													delayMs: 500,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: steer_queue_dock_module_css_default.action,
														"aria-label": t("queue.edit"),
														onClick: () => {
															if (isQueueTransactionActive(sid)) return;
															setEditing({
																id: `frozen:${i}`,
																text
															});
														},
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconEditOutlineMedium, { size: 14 })
													})
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
													label: t("queue.remove"),
													side: "bottom",
													delayMs: 500,
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
														type: "button",
														className: steer_queue_dock_module_css_default.action,
														"aria-label": t("queue.remove"),
														onClick: () => {
															if (!isQueueTransactionActive(sid)) removePendingAt(sid, i);
														},
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineMedium, { size: 14 })
													})
												}),
												/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
													className: steer_queue_dock_module_css_default.plan,
													role: "group",
													"aria-label": t("steer.later.aria"),
													children: [
														/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
															label: t("steer.now"),
															side: "bottom",
															delayMs: 500,
															portal: true,
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
																type: "button",
																className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierNow}`,
																"aria-label": t("steer.now"),
																"aria-pressed": entry.tier === "force" || void 0,
																onClick: () => {
																	if (!isQueueTransactionActive(sid)) setTierAt(sid, i, "force");
																},
																children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																	className: steer_queue_dock_module_css_default.dot,
																	"aria-hidden": true
																})
															})
														}),
														/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
															label: t("steer.next"),
															side: "bottom",
															delayMs: 500,
															portal: true,
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
																type: "button",
																className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierNext}`,
																"aria-label": t("steer.next"),
																"aria-pressed": entry.tier === "safe_point" || void 0,
																onClick: () => {
																	if (!isQueueTransactionActive(sid)) setTierAt(sid, i, "safe_point");
																},
																children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																	className: steer_queue_dock_module_css_default.dot,
																	"aria-hidden": true
																})
															})
														}),
														/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
															label: t("steer.later"),
															side: "bottom",
															delayMs: 500,
															portal: true,
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
																type: "button",
																className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierLater}`,
																"aria-label": t("steer.later"),
																"aria-pressed": entry.tier === "queue" || void 0,
																onClick: () => {
																	if (!isQueueTransactionActive(sid)) setTierAt(sid, i, "queue");
																},
																children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																	className: steer_queue_dock_module_css_default.dot,
																	"aria-hidden": true
																})
															})
														})
													]
												})
											] })
										}),
										/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
											className: steer_queue_dock_module_css_default.frozenMark,
											children: t("steer.frozenBadge")
										})
									]
								}, i);
							})
						}),
						frozen && /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("div", {
							className: steer_queue_dock_module_css_default.frozenAdd,
							children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("input", {
								type: "text",
								className: steer_queue_dock_module_css_default.frozenAddInput,
								value: frozenDraft,
								placeholder: t("steer.frozenAdd.placeholder"),
								"aria-label": t("steer.frozenAdd.placeholder"),
								onChange: (event) => {
									setFrozenDraft(event.currentTarget.value);
								},
								onKeyDown: (event) => {
									if (event.key === "Enter" && !event.nativeEvent.isComposing) {
										event.preventDefault();
										appendFrozen();
									}
								}
							}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
								label: t("steer.frozenAdd"),
								side: "bottom",
								delayMs: 500,
								children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
									type: "button",
									className: steer_queue_dock_module_css_default.action,
									"aria-label": t("steer.frozenAdd"),
									disabled: frozenDraft.trim() === "",
									onClick: appendFrozen,
									children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineMedium, { size: 14 })
								})
							})]
						}),
						/* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
							id: listId,
							className: steer_queue_dock_module_css_default.list,
							hidden: !listVisible,
							children: listVisible && queue.map((row, index) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
								className: `${steer_queue_dock_module_css_default.row} ${dragOver === index ? steer_queue_dock_module_css_default.rowDragOver : ""}`,
								"data-tier": badgeFor("queued") ?? void 0,
								"data-editing": editing?.id === row.id ? "" : void 0,
								draggable: queueMutable && !reorderUnsupported && busy === null && !frozen,
								title: queueMutable && !reorderUnsupported && busy === null && !frozen ? t("steer.dragReorder") : void 0,
								onDragStart: (event) => {
									dragIndex.current = index;
									event.dataTransfer.effectAllowed = "move";
									event.dataTransfer.setData("text/plain", String(index));
								},
								onDragOver: (event) => {
									if (dragIndex.current === null) return;
									event.preventDefault();
									setDragOver(index);
								},
								onDrop: (event) => {
									event.preventDefault();
									const from = dragIndex.current;
									dragIndex.current = null;
									setDragOver(null);
									if (from !== null) reorderTo(from, index);
								},
								onDragEnd: () => {
									dragIndex.current = null;
									setDragOver(null);
								},
								children: [
									queue.length === 1 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.lead,
										"aria-hidden": true,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconQueueOutlineMedium, {})
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SteerBadge, {
										tier: badgeFor("queued"),
										t
									}),
									editing?.id === row.id ? /* @__PURE__ */ (0, react_jsx_runtime.jsx)("textarea", {
										ref: editorRef,
										autoFocus: true,
										className: steer_queue_dock_module_css_default.editor,
										"aria-label": t("queue.edit"),
										rows: 1,
										value: editing.text,
										onChange: (event) => {
											setEditing({
												id: row.id,
												text: event.currentTarget.value
											});
										},
										onInput: (event) => {
											resizeEditor(event.currentTarget);
										},
										onKeyDown: (event) => {
											if (event.key === "Escape") {
												setEditing(null);
												return;
											}
											if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
												event.preventDefault();
												saveEdit();
											}
										}
									}) : /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.preview,
										children: row.text
									}),
									queueMutable && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: steer_queue_dock_module_css_default.actions,
										children: editing?.id === row.id ? /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
											label: t("queue.save"),
											side: "bottom",
											delayMs: 500,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: steer_queue_dock_module_css_default.action,
												"aria-label": t("queue.save"),
												disabled: busy !== null || editing.text.trim() === "",
												onClick: () => {
													saveEdit();
												},
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCheckOutlineMedium, { size: 14 })
											})
										}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
											label: t("queue.cancelEdit"),
											side: "bottom",
											delayMs: 500,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: steer_queue_dock_module_css_default.action,
												"aria-label": t("queue.cancelEdit"),
												disabled: busy !== null,
												onClick: () => {
													setEditing(null);
												},
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconCloseOutlineMedium, { size: 14 })
											})
										})] }) : /* @__PURE__ */ (0, react_jsx_runtime.jsxs)(react_jsx_runtime.Fragment, { children: [
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("steer.moveUp"),
												side: "bottom",
												delayMs: 500,
												disabled: frozen || reorderUnsupported,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("steer.moveUp"),
													title: reorderUnsupported ? t("steer.reorder.unsupported") : void 0,
													disabled: busy !== null || frozen || reorderUnsupported,
													onClick: () => {
														reorder(row.id, -1);
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronUpOutlineMedium, {})
												})
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("steer.moveDown"),
												side: "bottom",
												delayMs: 500,
												disabled: frozen || reorderUnsupported,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("steer.moveDown"),
													title: reorderUnsupported ? t("steer.reorder.unsupported") : void 0,
													disabled: busy !== null || frozen || reorderUnsupported,
													onClick: () => {
														reorder(row.id, 1);
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconChevronDownOutlineMedium, {})
												})
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("queue.edit"),
												side: "bottom",
												delayMs: 500,
												disabled: row.text === null,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("queue.edit"),
													title: row.text === null ? t("queue.edit.unsupported") : void 0,
													disabled: busy !== null || row.text === null,
													onClick: () => {
														if (row.text !== null) setEditing({
															id: row.id,
															text: row.text ?? ""
														});
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconEditOutlineMedium, { size: 14 })
												})
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
												label: t("queue.remove"),
												side: "bottom",
												delayMs: 500,
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
													type: "button",
													className: steer_queue_dock_module_css_default.action,
													"aria-label": t("queue.remove"),
													disabled: busy !== null,
													onClick: () => {
														applyAction(row.id, { kind: "remove" }, t("queue.removeFailed"));
													},
													children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconTrashOutlineMedium, { size: 14 })
												})
											}),
											/* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
												className: steer_queue_dock_module_css_default.plan,
												role: "group",
												"aria-label": t("steer.later.aria"),
												children: [
													/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
														label: t("steer.now"),
														side: "bottom",
														delayMs: 500,
														disabled: planDisabled || interruptUnsupported,
														portal: true,
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
															type: "button",
															className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierNow}`,
															"aria-label": t("steer.now"),
															title: planDisabled ? t("steer.unavailable.running") : interruptUnsupported ? t("steer.now.unsupported") : void 0,
															disabled: busy !== null || planDisabled || interruptUnsupported,
															onClick: () => {
																steerRow(row, "now");
															},
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																className: steer_queue_dock_module_css_default.dot,
																"aria-hidden": true
															})
														})
													}),
													/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
														label: t("steer.next"),
														side: "bottom",
														delayMs: 500,
														disabled: planDisabled,
														portal: true,
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
															type: "button",
															className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierNext}`,
															"aria-label": t("steer.next"),
															title: planDisabled ? t("steer.unavailable.running") : void 0,
															disabled: busy !== null || planDisabled,
															onClick: () => {
																steerRow(row, "next");
															},
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																className: steer_queue_dock_module_css_default.dot,
																"aria-hidden": true
															})
														})
													}),
													/* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
														label: t("steer.later"),
														side: "bottom",
														delayMs: 500,
														portal: true,
														children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
															type: "button",
															className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierLater}`,
															"aria-label": t("steer.later"),
															"aria-pressed": true,
															disabled: busy !== null || clearing,
															onClick: () => {},
															children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
																className: steer_queue_dock_module_css_default.dot,
																"aria-hidden": true
															})
														})
													})
												]
											})
										] })
									})
								]
							}, row.id))
						}),
						steering.length > 0 && /* @__PURE__ */ (0, react_jsx_runtime.jsx)("ul", {
							className: steer_queue_dock_module_css_default.steeringList,
							"data-steering-list": "",
							children: steering.map((row) => /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("li", {
								className: steer_queue_dock_module_css_default.row,
								"data-tier": badgeFor("steering") ?? void 0,
								children: [
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.lead,
										"aria-hidden": true,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.IconQueueOutlineMedium, {})
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)(SteerBadge, {
										tier: badgeFor("steering"),
										t
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
										className: steer_queue_dock_module_css_default.preview,
										children: row.text
									}),
									/* @__PURE__ */ (0, react_jsx_runtime.jsx)("div", {
										className: steer_queue_dock_module_css_default.actions,
										children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)(_deepseek_ai_dsh_client_ui_primitives.Tooltip, {
											label: t("steer.revoke"),
											side: "bottom",
											delayMs: 500,
											disabled: row.text === null,
											children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
												type: "button",
												className: `${steer_queue_dock_module_css_default.tier} ${steer_queue_dock_module_css_default.tierLater}`,
												"aria-label": t("steer.revoke"),
												title: row.text === null ? t("steer.revoke.unsupported") : void 0,
												disabled: busy !== null || row.text === null || frozen,
												onClick: () => {
													revokeToLater(row);
												},
												children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
													className: steer_queue_dock_module_css_default.dot,
													"aria-hidden": true
												})
											})
										})
									})
								]
							}, row.id))
						})
					]
				})
			});
		}
		/** Badge label keys per tier. */
		const BADGE_KEYS = {
			now: "steer.badge.now",
			next: "steer.badge.next",
			later: "steer.badge.later"
		};
		/** Badge tint classes per tier (present at bundle time; typed through the css-modules declaration). */
		const BADGE_CLASSES = {
			now: steer_queue_dock_module_css_default.badgeNow,
			next: steer_queue_dock_module_css_default.badgeNext,
			later: steer_queue_dock_module_css_default.badgeLater
		};
		/** One row's tier badge: colored dot + label; context rows render nothing. */
		function SteerBadge({ tier, t }) {
			if (tier === null) return null;
			return /* @__PURE__ */ (0, react_jsx_runtime.jsxs)("span", {
				className: `${steer_queue_dock_module_css_default.badge} ${BADGE_CLASSES[tier]}`,
				"data-badge": tier,
				children: [/* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: steer_queue_dock_module_css_default.dot,
					"aria-hidden": true
				}), /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: steer_queue_dock_module_css_default.badgeLabel,
					children: t(BADGE_KEYS[tier])
				})]
			});
		}
		//#endregion
		//#region src/client/session-guard-bridge.ts
		/**
		* input-traffic ↔ dsh-session-guard 透传桥（D8 fail-open）。
		*
		* input-traffic **只做冻结增强**（队列冻结/解冻），服务端会话门（暂停/恢复会话）
		* 归 dsh-session-guard 插件。冻结/解冻按钮触发时，尽力调用
		* `sessionGuard.stopNextTurn` / `resume`；**插件未装**（路由 404 / 网络失败 /
		* 返回错误）→ 静默跳过，**绝不报错**，前端冻结仍正常生效。
		*
		* 不吸收任何 auto-continue / 重试逻辑（重试归后端 dsh-session-guard，D9）。
		*/
		/** 尽力调用 sessionGuard.stopNextTurn（停掉 session 下一回合）。失败静默。 */
		async function sessionGuardStopNextTurn(sessionId) {
			return callGuard(sessionId, "stopNextTurn");
		}
		/** 尽力调用 sessionGuard.resume。失败静默。 */
		async function sessionGuardResume(sessionId) {
			return callGuard(sessionId, "resume");
		}
		async function callGuard(sessionId, action) {
			try {
				const res = await fetch("/session-guard/rpc", {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify({
						sessionId,
						action
					})
				});
				if (!res.ok) return false;
				return (await res.json().catch(() => null))?.ok === true;
			} catch {
				return false;
			}
		}
		try {
			globalThis.__DSH_SESSION_GUARD_BRIDGE__ = true;
		} catch {}
		//#endregion
		//#region \0dsh-css:src/client/freeze-button.module.css.mjs
		const css = "._Q1XiW_freeze{border:1px solid var(--dsw-alias-border-l3,#0000001f);height:24px;color:var(--dsw-alias-label-secondary,#6b7280);cursor:pointer;white-space:nowrap;background:0 0;border-radius:6px;align-items:center;gap:4px;padding:0 8px;font-size:12px;display:inline-flex}._Q1XiW_freeze:hover:not(:disabled){background:var(--dsw-alias-interactive-bg-hover,#0000000a)}._Q1XiW_freeze[aria-pressed=true]{border-color:var(--dsw-alias-state-success-primary,#30a46c);color:var(--dsw-alias-state-success-primary,#30a46c);background:color-mix(in srgb, var(--dsw-alias-state-success-primary,#30a46c) 8%, transparent)}._Q1XiW_label{font-size:12px}";
		const tagId = "dsh-input-traffic/freeze-button.module.css";
		if (typeof document !== "undefined" && document.querySelector("style[data-plugin-css=" + JSON.stringify(tagId) + "]") === null) {
			const tag = document.createElement("style");
			tag.dataset.plugin = "dsh-input-traffic";
			tag.dataset.pluginCss = tagId;
			tag.textContent = css;
			document.head.appendChild(tag);
		}
		var freeze_button_module_css_default = {
			"freeze": "_Q1XiW_freeze",
			"label": "_Q1XiW_label"
		};
		//#endregion
		//#region src/client/freeze-button.tsx
		/**
		* Session freeze/resume control, mounted in the composer's right tool row
		* (`conversation.input.right`) so it is reachable before anything queues.
		*
		* Peak-hour pause semantics: freeze does NOT interrupt the running turn —it
		* finishes naturally. The queued messages are detached (removed, preserved in
		* the shared store), so the driver finds no pending work and stops after the
		* current turn. Resume re-submits the preserved texts, waking the driver and
		* continuing the queue.
		*
		* dsh-session-guard 协作（D8 fail-open）：
		* - 冻结 = 前端摘队列（本插件）+ composer block（阻止新输入漏进对话） + 尽力调服务端
		*   sessionGuard.stopNextTurn（停掉 session 下一回合；session-guard 未装时静默跳过）。
		* - 解冻 = 清 composer block + **先** await sessionGuard.resume（让被打断回合的自然
		*   下一步先发生），**再**重投队列（later 级条目因此排在自然 next turn 之后，不再插队）。
		* - 本插件只做冻结增强，不承担重试/暂停决策（归后端，D9）。
		*/
		/**
		* Freeze/resume toggle for the peak-hour scenario.
		* @param props - slot props; the session snapshot drives the detach list.
		*/
		function FreezeButton({ useProjection, updateQueue, readQueueRow, cancel, send, sendSteer, sessionId, setComposerBlock, notify, t }) {
			const sid = sessionId ?? "";
			const { frozen } = (0, react.useSyncExternalStore)(freezeStore.subscribe, () => freezeStore.getSnapshot(sid));
			const inbox = useProjection("inbox");
			const raisedBlock = (0, react.useRef)(false);
			const port = {
				updateQueue,
				readQueueRow,
				cancel,
				send,
				sendSteer,
				blockReason: t("steer.frozenInput"),
				setComposerBlock: (reason) => {
					raisedBlock.current = reason !== void 0;
					setComposerBlock?.(reason);
				},
				stopNextTurn: () => sessionGuardStopNextTurn(sid),
				resumeGuard: () => sessionGuardResume(sid)
			};
			const freeze = async () => {
				const humanSteering = (inbox?.["next-step"] ?? []).filter(isHumanSteer);
				const steeredIds = new Set(humanSteering.map((row) => row.id));
				const rows = [...inbox?.["next-turn"] ?? [], ...humanSteering].map((row) => ({
					id: row.id,
					text: textOf(row.content) ?? row.text ?? null
				}));
				try {
					await freezeQueue(sid, rows, steeredIds, port);
				} catch {
					notify("error", t("steer.freezeFailed"));
				}
			};
			const resume = async () => {
				try {
					await resumeQueue(sid, port);
				} catch {
					notify("error", t("steer.resumeFailed"));
				}
			};
			/**
			* The dock can empty the frozen queue on its own (delete the last pending row).
			*
			* `freeze-store` derives `frozen` from the list now, so the banner goes away —
			* but the composer block is raised by *this* control, and only `resume()` used
			* to lower it. Left alone, the input stayed inert with no visible freeze: the
			* mirror image of the stuck banner reported in issue #5 (defect 2). Lower it
			* here whenever the store reports unfrozen while we still hold the block.
			*/
			(0, react.useEffect)(() => {
				if (frozen && !raisedBlock.current) {
					raisedBlock.current = true;
					setComposerBlock?.(t("steer.frozenInput"));
				}
				if (!frozen && raisedBlock.current) {
					raisedBlock.current = false;
					setComposerBlock?.(void 0);
				}
			}, [
				frozen,
				setComposerBlock,
				t
			]);
			return /* @__PURE__ */ (0, react_jsx_runtime.jsx)("button", {
				type: "button",
				className: freeze_button_module_css_default.freeze,
				"aria-label": frozen ? t("steer.resume") : t("steer.freeze"),
				"aria-pressed": frozen || void 0,
				title: frozen ? t("steer.frozen") : void 0,
				onClick: () => {
					if (frozen) resume();
					else freeze();
				},
				children: /* @__PURE__ */ (0, react_jsx_runtime.jsx)("span", {
					className: freeze_button_module_css_default.label,
					children: frozen ? t("steer.resume") : t("steer.freeze")
				})
			});
		}
		//#endregion
		//#region src/client/star-row-copy.ts
		/**
		* star-row 真源（面板 star 快车道行，v1）——纯 DOM 实现，零依赖。
		*
		* 副本约束：生成文件名 star-row-copy.ts，头部须保留 /** 块注释，单行 ≤140
		* 字宽（sidebar-fold 仓 lint 门禁：max-line + file-header）。
		*
		* 契约（对齐 panel-star-row spec）：
		*  - 渲染一行 <a>：GitHub 单色 SVG + `owner/name`；variant A 追加一句工程话术；
		*  - 整行即链接（A/L 档），新标签页打开；不做弹窗、不做按钮交互；
		*  - 文案内嵌 10 语，按 `document.documentElement.lang` 前缀自选
		*    （同 sidebar-fold `pickDictionary` 口径），不依赖宿主 locale 服务，
		*    避免逐仓动字典文件；
		*  - 样式一次性注入 <style data-dsh-star-row>，色随 currentColor，深浅主题自适应；
		*  - 副本由 _tools/star-row/sync.mjs 生成到各仓 `src/client/star-row-copy.ts`
		*    （文件名含 copy，locale 守卫豁免规则命中），改副本无效，改真源后重跑 sync。
		*
		* 每仓生成时在文件头部烘焙 REPO_URL / STAR_NS / STAR_VARIANT 三个常量。
		*/
		/** 生成段：REPO_URL / STAR_NS / STAR_VARIANT 由 sync 注入。 */
		const REPO_URL = "https://github.com/drscrewdriver/dsh-input-traffic";
		const STAR_NS = "input-traffic";
		const STAR_LANGS = [
			"zh",
			"en",
			"ja",
			"ko",
			"fr",
			"de",
			"it",
			"ru",
			"es",
			"pt"
		];
		/** GitHub mark（Simple Icons / octicon 轮廓，24 视口），fill 随 currentColor。 */
		const GITHUB_MARK_PATH = "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332 -5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";
		const STYLE_ID = "dsh-star-row-style";
		const STYLE_CSS = [
			".dsh-star-row{display:flex;align-items:center;gap:7px;font-size:12px;",
			"line-height:1.5;color:inherit;text-decoration:none;opacity:.72;padding:3px 0;",
			"margin-top:6px;min-width:0;flex-wrap:wrap}",
			".dsh-star-row:hover{opacity:1;text-decoration:underline}",
			".dsh-star-row svg{width:14px;height:14px;flex:none;display:block}",
			".dsh-star-row .dsh-star-ask{opacity:.85;font-weight:400}"
		].join("");
		const STAR_FOOT_COPY = {
			zh: {
				ask: "觉得好用？",
				star: "去 GitHub 点个 Star",
				issue: "反馈建议 / 提 issue",
				support: "我已支持"
			},
			en: {
				ask: "Finding it useful?",
				star: "Star on GitHub",
				issue: "Feedback / open an issue",
				support: "Supported, thanks"
			},
			ja: {
				ask: "お役に立っていますか？",
				star: "GitHub でスター",
				issue: "ご意見・不具合報告",
				support: "サポートしました"
			},
			ko: {
				ask: "유용한가요?",
				star: "GitHub 에서 스타",
				issue: "피드백 / 이슈 열기",
				support: "지원했습니다"
			},
			fr: {
				ask: "Utile ?",
				star: "Une étoile sur GitHub",
				issue: "Retour / ouvrir un ticket",
				support: "Déjà soutenu"
			},
			de: {
				ask: "Hilfreich?",
				star: "Stern auf GitHub",
				issue: "Feedback / Issue öffnen",
				support: "Unterstützt, danke"
			},
			it: {
				ask: "Ti è utile?",
				star: "Stella su GitHub",
				issue: "Feedback / apri una issue",
				support: "Ho già supportato"
			},
			ru: {
				ask: "Полезно?",
				star: "Звезда на GitHub",
				issue: "Отзыв / открыть issue",
				support: "Уже поддержал"
			},
			es: {
				ask: "¿Te resulta útil?",
				star: "Danos una estrella",
				issue: "Sugerencias / abrir issue",
				support: "Ya lo apoyé"
			},
			pt: {
				ask: "Achou útil?",
				star: "Dê uma estrela no GitHub",
				issue: "Feedback / abrir uma issue",
				support: "Já apoiei"
			}
		};
		const STAR_FOOT_STYLE_ID = "dsh-star-foot-style";
		const STAR_FOOT_STYLE = [
			".dsh-star-foot{display:flex;flex-direction:column;align-items:flex-start;gap:6px;",
			"font-size:12px;line-height:1.6;color:inherit;opacity:.85;margin-top:10px}",
			".dsh-star-foot:hover{opacity:1}",
			".dsh-star-foot-line{display:flex;align-items:center;gap:6px;flex-wrap:wrap;min-width:0}",
			".dsh-star-foot .dsh-star-ver{opacity:.6;font-variant-numeric:tabular-nums}",
			".dsh-star-foot .dsh-star-dot{opacity:.4}",
			".dsh-star-foot .dsh-star-ask{opacity:.8;font-weight:400}",
			".dsh-star-btn{display:inline-flex;align-items:center;gap:4px;flex:none;appearance:none;",
			"font:inherit;font-size:11px;line-height:1.5;padding:2px 10px;border-radius:999px;",
			"border:1px solid currentColor;background:transparent;color:inherit;cursor:pointer;",
			"text-decoration:none;opacity:.75}",
			".dsh-star-btn:hover{opacity:1;text-decoration:none}",
			".dsh-star-foot-collapsed{display:flex;align-items:center;gap:8px;flex-wrap:wrap;",
			"font-size:12px;line-height:1.6;color:inherit;opacity:.72;margin-top:10px}",
			".dsh-star-foot-collapsed .dsh-star-row{display:inline-flex;align-items:center;gap:7px;",
			"color:inherit;text-decoration:none}",
			".dsh-star-foot-collapsed a{color:inherit;text-decoration:none}"
		].join("");
		/** 宿主语言标签归一：取 `documentElement.lang` 的前缀，命中 STAR_LANGS 即用。 */
		function starLang() {
			const low = (typeof document !== "undefined" && document.documentElement.lang || "").toLowerCase();
			for (const cand of STAR_LANGS) if (low.startsWith(cand)) return cand;
			return "en";
		}
		/** v4 确认键：只有按「我已支持」才写（v3 的 `v3.supported` 已作废，加载即清）。 */
		const STAR_SUPPORT_KEY = "dsh.star." + STAR_NS + ".v4.supported";
		/** 三个作废旧键：读到即清、不迁值。 */
		const STAR_SUPPORTED_KEY_V3 = "dsh.star." + STAR_NS + ".v3.supported";
		const STAR_DISMISS_KEY_V2 = "dsh.star." + STAR_NS + ".v2.dismissed";
		const STAR_DISMISS_KEY_V1 = "dsh.star." + STAR_NS + ".dismissed";
		/** 是否已确认支持过。隐私模式读失败按未确认处理（只影响本次会话）。 */
		function starSupported() {
			try {
				return localStorage.getItem(STAR_SUPPORT_KEY) === "1";
			} catch {
				return false;
			}
		}
		/** 加载即清三个旧键（v3.supported + v2 误点自动收敛的脏数据），不迁值。 */
		function cleanLegacyStarKeys() {
			try {
				if (localStorage.getItem(STAR_SUPPORTED_KEY_V3) !== null) localStorage.removeItem(STAR_SUPPORTED_KEY_V3);
				if (localStorage.getItem(STAR_DISMISS_KEY_V2) !== null) localStorage.removeItem(STAR_DISMISS_KEY_V2);
				if (localStorage.getItem(STAR_DISMISS_KEY_V1) !== null) localStorage.removeItem(STAR_DISMISS_KEY_V1);
			} catch {}
		}
		/** 记住「我已支持」。隐私模式写失败不报错：本次收敛、刷新复活。 */
		function starSupport() {
			try {
				localStorage.setItem(STAR_SUPPORT_KEY, "1");
			} catch {}
		}
		/** 一次性注入页脚样式。 */
		function injectFootStyle(d) {
			if (d.getElementById(STAR_FOOT_STYLE_ID)) return;
			const style = d.createElement("style");
			style.id = STAR_FOOT_STYLE_ID;
			style.textContent = STAR_FOOT_STYLE;
			d.head.appendChild(style);
		}
		/** 页脚里的一段：可点即 <a>，纯文字即 <span>。 */
		function footItem(d, tag, text, href) {
			const el = d.createElement(tag);
			el.className = "dsh-star-ask";
			if (tag === "a" && href) {
				const a = el;
				a.href = href;
				a.target = "_blank";
				a.rel = "noopener noreferrer";
			}
			el.textContent = text;
			return el;
		}
		/** 描边胶囊动作：链接与按钮共用一套外观（issue 也不再是裸链接）。 */
		function footBtn(d, tag, text, href) {
			const el = d.createElement(tag);
			el.className = "dsh-star-btn";
			if (tag === "a" && href) {
				const a = el;
				a.href = href;
				a.target = "_blank";
				a.rel = "noopener noreferrer";
			}
			if (tag === "button") el.type = "button";
			el.textContent = text;
			return el;
		}
		/** 分隔点。 */
		function footDot(d) {
			const dot = d.createElement("span");
			dot.className = "dsh-star-dot";
			dot.textContent = "·";
			return dot;
		}
		/** 收敛态：仓库地址（中性链接）+ 独立 💬 issue；星号话术与按钮都不再出现。 */
		function collapsedFoot(neutral, d, issuesUrl) {
			const box = d.createElement("div");
			box.className = "dsh-star-foot-collapsed";
			neutral.className = "dsh-star-row";
			box.appendChild(neutral);
			box.appendChild(footBtn(d, "a", "💬 " + (STAR_FOOT_COPY[starLang()] ?? STAR_FOOT_COPY.en).issue, issuesUrl));
			return box;
		}
		/**
		* S 档：两行页脚；非 S 档返回 null（走裸链接原路径）。
		* 已确认支持 → 收敛态；⭐ / 💬 仅跳转不收敛；只有「我已支持」按钮写 v4 新键并收敛。
		*/
		function extendedStarRow(neutral, d) {
			cleanLegacyStarKeys();
			const copy = STAR_FOOT_COPY[starLang()] ?? STAR_FOOT_COPY.en;
			const issuesUrl = REPO_URL.replace(/\/+$/, "") + "/issues/new";
			if (starSupported()) return collapsedFoot(neutral, d, issuesUrl);
			injectFootStyle(d);
			const row = d.createElement("div");
			row.className = "dsh-star-foot";
			const line1 = d.createElement("div");
			line1.className = "dsh-star-foot-line";
			const ver = d.createElement("span");
			ver.className = "dsh-star-ver";
			ver.textContent = "v0.7.48-rc.1";
			line1.appendChild(ver);
			line1.appendChild(footDot(d));
			line1.appendChild(footItem(d, "span", copy.ask));
			line1.appendChild(footBtn(d, "a", "⭐ " + copy.star, REPO_URL));
			line1.appendChild(footDot(d));
			const support = d.createElement("button");
			support.type = "button";
			support.className = "dsh-star-btn dsh-star-support";
			support.textContent = copy.support;
			support.addEventListener("click", function() {
				starSupport();
				if (row.parentNode) row.parentNode.replaceChild(collapsedFoot(neutral, d, issuesUrl), row);
			});
			line1.appendChild(support);
			const line2 = d.createElement("div");
			line2.className = "dsh-star-foot-line";
			line2.appendChild(footBtn(d, "a", "💬 " + copy.issue, issuesUrl));
			row.appendChild(line1);
			row.appendChild(line2);
			return row;
		}
		/** 在目标文档上建出快车道行（一次性注入样式）。纯 DOM，React 仓经 ref 回调挂载。 */
		function mountStarRow(doc) {
			const d = doc ?? document;
			if (!d.getElementById(STYLE_ID)) {
				const tag = d.createElement("style");
				tag.id = STYLE_ID;
				tag.textContent = STYLE_CSS;
				d.head.appendChild(tag);
			}
			const match = REPO_URL.match(/github\.com\/([^/]+\/[^/#?]+)/);
			const repo = match ? match[1] : "drscrewdriver";
			const a = d.createElement("a");
			a.className = "dsh-star-row";
			a.href = REPO_URL;
			a.target = "_blank";
			a.rel = "noreferrer";
			a.dataset.starNs = STAR_NS;
			const svg = d.createElementNS("http://www.w3.org/2000/svg", "svg");
			svg.setAttribute("viewBox", "0 0 24 24");
			svg.setAttribute("aria-hidden", "true");
			const path = d.createElementNS("http://www.w3.org/2000/svg", "path");
			path.setAttribute("fill", "currentColor");
			path.setAttribute("d", GITHUB_MARK_PATH);
			svg.appendChild(path);
			a.appendChild(svg);
			const label = d.createElement("span");
			label.textContent = repo;
			a.appendChild(label);
			const row = extendedStarRow(a, d);
			if (row) return row;
			return a;
		}
		//#endregion
		//#region src/client/family-card.tsx
		/**
		* 输入流量 —— 「起子插件设置」family tab 的只读状态卡。
		*
		* 本插件是纯 client 接管型：没有自有 Config，busyEnter 在 apply 时钉死为
		* `queue`（写 ui-conversation entry），官方 General 行同时被压掉。因此这张卡
		* **只读**：展示钉死状态与使用说明，不提供任何写入口——提供 busyEnter 切换
		* 会与接管设计（apply 重新钉死）打架。
		*
		* 数据面：`configForms.get('ui-conversation')` 的快照（跨 entry 读，宿主
		* describe 镜像对该 entry 本就服务——官方 Enter 行就是它的编辑器）。
		*/
		const row = {
			display: "flex",
			alignItems: "center",
			justifyContent: "space-between",
			gap: 12,
			padding: "8px 0",
			fontSize: 13
		};
		const label = { color: "var(--dsw-alias-label-primary, inherit)" };
		const dim = {
			color: "var(--dsw-alias-label-tertiary, rgba(127,127,127,.8))",
			fontSize: 12,
			lineHeight: 1.5
		};
		/** 无 scope 时的降级快照（模块级常量：useSyncExternalStore 要求稳定引用）。 */
		const DEGRADED_SNAPSHOT = {
			status: "unavailable",
			value: void 0,
			writable: false
		};
		function InputTrafficFamilyCard({ scope, t }) {
			const snapshot = (0, react.useSyncExternalStore)((listener) => scope?.subscribe(listener) ?? (() => {}), () => scope?.getSnapshot() ?? DEGRADED_SNAPSHOT);
			const tr = (key) => t ? t(key) : FALLBACK_ZH[key] ?? key;
			if (!scope) return (0, react.createElement)("div", { style: {
				display: "grid",
				gap: 6
			} }, (0, react.createElement)("p", { style: {
				...dim,
				margin: 0
			} }, `${tr("family.desc")}（当前宿主设置服务不可用 — 只读）`));
			const pinned = snapshot.value?.busyEnter ?? "queue";
			return (0, react.createElement)("div", { style: {
				display: "grid",
				gap: 6
			} }, (0, react.createElement)("div", { style: row }, (0, react.createElement)("span", { style: label }, tr("family.busyEnter")), (0, react.createElement)("span", { style: dim }, `busyEnter = ${pinned}`)), (0, react.createElement)("p", { style: {
				...dim,
				margin: 0
			} }, tr("family.desc")), (0, react.createElement)("span", { ref: (node) => {
				if (node && !node.firstChild) node.appendChild(mountStarRow());
			} }));
		}
		/** 无 locale 服务时的中文兜底（与 zh 字典键一一对应）。 */
		const FALLBACK_ZH = {
			"family.busyEnter": "busy-Enter 行为（本插件接管）",
			"family.desc": "普通回车在繁忙时进入排队（queue），不会打断当前回答；打断请用输入区的冻结/转向按钮。该行为由本插件自动接管，无需配置。"
		};
		//#endregion
		//#region src/client/hide-enter-row.tsx
		/** Render nothing: the official busy-Enter row is hidden while mounted. */
		function HideEnterRow(_props) {
			return null;
		}
		//#endregion
		//#region src/client/queue-reconciliation.ts
		/**
		* Read one queue row's fate from the host.
		* @param remote - the remote session face (`ctx.remote`).
		* @param sessionId - owning session id.
		* @param id - the ORIGINAL queue id, as it was before the removal request.
		* @returns `queued` (still listed — never replay), `removed` (durably gone —
		*   replay the preserved copy) or `claimed` (the agent owns it — never replay).
		* @throws `QUEUE_REMOVAL_UNCONFIRMED` when the host cannot prove either way.
		*/
		async function readHostQueueRow(remote, sessionId, id) {
			const session = remote.session;
			if (session === void 0) throw new Error("QUEUE_REMOVAL_UNCONFIRMED");
			const state = await session.state({ sessionId }).catch(() => void 0);
			if (state === void 0 || state.ok !== true || state.value === void 0) throw new Error("QUEUE_REMOVAL_UNCONFIRMED");
			if (state.value.queue?.some((row) => row.id === id) === true) return "queued";
			const later = [];
			let beforeSeq;
			for (;;) {
				const page = await session.events({
					address: {
						kind: "session",
						sessionId
					},
					throughSeq: state.value.cursor,
					beforeSeq
				}).catch(() => void 0);
				if (page === void 0 || page.ok !== true || page.value === void 0) throw new Error("QUEUE_REMOVAL_UNCONFIRMED");
				const records = page.value.records;
				for (const { event } of [...records].reverse()) {
					if (event.type === "user/message" && event.data?.id === id) return "claimed";
					if (event.type !== "agent/inbox/spliced" || event.data === void 0) continue;
					const splice = event.data;
					const insertedAt = (splice.inserted ?? []).findIndex((row) => row.id === id);
					if (insertedAt < 0) {
						later.push(splice);
						continue;
					}
					let index = splice.start + insertedAt;
					for (const change of [...later].reverse()) {
						if (change.target !== splice.target) continue;
						const count = change.removedCount ?? 0;
						if (index >= change.start && index < change.start + count) return change.outcome === "canceled" ? "removed" : "claimed";
						if (index >= change.start) index += (change.inserted ?? []).length - count;
					}
					throw new Error("QUEUE_REMOVAL_UNCONFIRMED");
				}
				const first = records[0]?.event.seq;
				if (page.value.hasMore !== true || first === void 0 || beforeSeq !== void 0 && first >= beforeSeq) throw new Error("QUEUE_REMOVAL_UNCONFIRMED");
				beforeSeq = first;
			}
		}
		//#endregion
		//#region src/client/rc2-session-port.ts
		/**
		* Steer one plain-text message into the session behind `ctx`.
		* @param ctx - the agent-scoped context whose session receives the message.
		* @param sessions - the client session registry.
		* @param text - message text.
		*/
		async function sendAtSafePoint(ctx, sessions, text) {
			const id = sessions.scopeOf(ctx);
			if (id === void 0) throw new Error("STEER_REQUIRES_SESSION_SCOPE");
			const binding = sessions.binding(id);
			if (binding === void 0) throw new Error("STEER_SESSION_NOT_RETAINED");
			const result = await binding.session.prompt([{
				type: "text",
				text
			}], "steer");
			if (result.ok !== true) throw new Error(`STEER_ADMISSION_FAILED:${result.error?.code ?? "unknown"}`);
		}
		//#endregion
		//#region src/client/bridge-scope.ts
		/** Must match src/bridge.ts bridgeRoutesFor character for character. */
		function bridgeRoutesFor(ns) {
			return {
				describe: `/api/${ns}/settings/describe`,
				mutate: `/api/${ns}/settings/mutate`
			};
		}
		var BridgeDocHandle = class {
			snapshot = {
				status: "pending",
				value: void 0,
				writable: true
			};
			listeners = /* @__PURE__ */ new Set();
			revision;
			inflight;
			routes;
			constructor(ns) {
				this.routes = bridgeRoutesFor(ns);
				this.refresh();
			}
			/** The bridge transport is shape-agnostic; the ns payload narrows at this boundary. */
			getSnapshot() {
				return this.snapshot;
			}
			subscribe(listener) {
				this.listeners.add(listener);
				return () => {
					this.listeners.delete(listener);
				};
			}
			async set(field, value) {
				await this.mutate([{
					op: "set",
					path: [field],
					value
				}]);
			}
			notify() {
				for (const l of [...this.listeners]) l();
			}
			async request(path, body) {
				const response = await fetch(path, {
					method: "POST",
					headers: { "content-type": "application/json" },
					body: JSON.stringify(body ?? {})
				});
				if (!response.ok) throw new Error(`bridge ${path} HTTP ${response.status}`);
				return await response.json();
			}
			async refresh() {
				if (this.inflight !== void 0) return this.inflight;
				this.inflight = (async () => {
					try {
						const body = await this.request(this.routes.describe);
						if (body.ok && body.value?.descriptor !== void 0) {
							const d = body.value.descriptor;
							this.revision = typeof d.revision === "number" ? d.revision : void 0;
							this.snapshot = {
								status: "ready",
								value: d.value,
								writable: body.value.writable !== false
							};
						} else this.snapshot = {
							status: "error",
							value: void 0,
							writable: false
						};
					} catch {
						this.snapshot = {
							status: "error",
							value: void 0,
							writable: false
						};
					} finally {
						this.inflight = void 0;
					}
					this.notify();
				})();
				return this.inflight;
			}
			async mutate(ops) {
				const body = await this.request(this.routes.mutate, {
					ops,
					expectedRevision: this.revision
				});
				if (body.ok && body.value?.descriptor !== void 0) {
					const d = body.value.descriptor;
					this.revision = typeof d.revision === "number" ? d.revision : void 0;
					this.snapshot = {
						status: "ready",
						value: d.value,
						writable: this.snapshot.writable
					};
				} else if (body.code === "settings-conflict") await this.refresh();
				else throw new Error(`bridge mutate failed: ${body.code ?? "unknown"} ${body.message ?? ""}`);
				this.notify();
			}
		};
		//#endregion
		//#region src/client/compat.ts
		/**
		* Pin the busy-Enter field through whichever durable-settings service this
		* host line carries, then hand the resolved scope to `onScope`.
		*
		* Both variants are scoped sub-injects: on a host without the service the
		* fiber waits forever WITHOUT blocking the plugin's other faces (same posture
		* as the family tab's slot-inject when the family holder is absent).
		*/
		function registerSettingsFaces(ctx, deps) {
			const scopeInject = ctx.inject;
			scopeInject(["configForms"], (scope) => {
				const forms = scope.configForms;
				if (forms === void 0) return;
				const handle = forms.get(deps.namespace);
				handle.set(deps.field, deps.value).catch((error) => {
					deps.onError?.(error);
				});
				deps.onScope(handle);
			});
			scopeInject(["settingsScope"], (scope) => {
				const settingsScope = scope.settingsScope;
				if (settingsScope === void 0) return;
				const handle = settingsScope.bind({ namespace: deps.namespace });
				handle.set(deps.field, deps.value).catch((error) => {
					deps.onError?.(error);
				});
				deps.onScope(handle);
			});
		}
		/**
		* Draft back-fill normalized across host lines: prefers the direct
		* `.setDraft` (0.1.7+), falls back to the `.actions` parking spot (≤0.1.5).
		* Pure shape probing on the conversation row object — no version reads.
		*/
		function draftWriter(conversation, actx) {
			return (text) => {
				const row = conversation.input.for(actx);
				if (typeof row.setDraft === "function") row.setDraft(text);
				else row.actions?.setDraft(text);
			};
		}
		//#endregion
		//#region src/client/family-host.ts
		/**
		* 家族容器兜底接管（family host backstop）。
		*
		* 为什么需要：本插件把设置卡挂在 `dsh-family.tab` 上，而那个子席位由**别的插件**
		* （thinking-levels / session-guard / session-steward / dsh-mcp-registry）声明。
		* 宿主的规则是「注册未声明的槽直接抛」，且声明全局唯一、先到先得——所以只要那几家
		* 全部让位或声明失败，本插件的设置面就整轮启动不可见，而且**不报任何错**
		* （inject 工厂在槽未声明时压根不跑）。
		*
		* 本模块把"看不见"变成"自己上位"：延迟到分级时刻检查**自己的 tab 工厂有没有被跑过**
		* ——那是插件侧唯一合法的「有人声明了吗」探针（宿主只在声明成立后才执行工厂）。
		* 没跑过 → 自己注册一个通用容器，声明子席位，按账本渲染所有贡献卡（含自己的）。
		*
		* declare-or-withdraw：声明子席位失败（别人已持有）时**绝不**退回不带 children 的
		* 裸注册——残废容器会占住导航行、让后来者按「已有 dsh-family」集体退场，
		* 这正是 2026-10-14 家族面板丢失的成因。
		*/
		/** 家族节固定 id 与子席位 key（与 thinking-levels 的声明严格一致）。 */
		const FAMILY_SECTION_ID = "dsh-family";
		const FAMILY_CHILD_KEY = "dsh-family.tab";
		const FAMILY_CLAIM_STEP_MS = 900;
		/** 派生而非硬编码：改 rank 表就自动改时刻。 */
		const FAMILY_CLAIM_DELAY_MS = 1100;
		/** 接管行的遮蔽优先级：必须大于任何正牌 owner（TL 无=0、guard=10），
		* 这样 owner 一旦上位就自然遮蔽本兜底行（宿主规则：同 cell 最低者渲染）。 */
		const FAMILY_HOST_PRIORITY = 50;
		const NO_TABS = [];
		/** 通用容器渲染：按 order 依次画出账本里每张贡献卡，不含任何"本插件特例"。 */
		function FamilyHostSection(props) {
			const raw = props.hooks?.tabs;
			const [polled, setPolled] = (0, react.useState)(() => raw?.getSnapshot() ?? NO_TABS);
			(0, react.useEffect)(() => {
				if (props.useTabs !== void 0 || raw === void 0) return;
				return raw.subscribe(() => setPolled(raw.getSnapshot()));
			});
			const tabs = props.useTabs !== void 0 ? props.useTabs((value) => value) : polled;
			const ownId = props.ownId ?? "__own__";
			const rows = props.renderOwn ? [{
				id: ownId,
				order: Number.NEGATIVE_INFINITY,
				label: ownId
			}, ...tabs.filter((tab) => tab.id !== ownId)] : tabs;
			return (0, react.createElement)("div", { style: {
				display: "grid",
				gap: "12px"
			} }, rows.map((row) => (0, react.createElement)("div", { key: row.id }, props.renderOwn && row.id === ownId ? props.renderOwn() : props.renderSlot ? props.renderSlot(FAMILY_CHILD_KEY, {}, {
				only: row.id,
				fallback: null
			}) : props.renderContributor?.(row.id) ?? null)));
		}
		/** 取条目上的具名面（宿主条目是结构化对象，这里只做安全读取）。 */
		function face(entry, key) {
			if (entry === null || typeof entry !== "object") return void 0;
			return entry[key];
		}
		/** 条目的 options 收窄（宿主侧是结构化对象，缺失时当空对象读）。 */
		function optionsOf(entry) {
			const raw = face(entry, "options");
			return raw !== null && typeof raw === "object" ? raw : {};
		}
		/** 把账本条目投影成标题行：label 可能是函数，抛错退化成 id，绝不带崩整节。 */
		function projectLedger(slots) {
			return slots.entries(FAMILY_CHILD_KEY).map((rawEntry) => {
				const options = rawEntry.options ?? {};
				const id = String(options["id"] ?? "");
				const rawLabel = options["label"];
				let label = id;
				if (typeof rawLabel === "function") try {
					label = String(rawLabel() ?? id);
				} catch {
					label = id;
				}
				else if (typeof rawLabel === "string") label = rawLabel;
				return {
					id,
					order: Number(options["order"] ?? 0),
					label
				};
			}).sort((a, b) => a.order - b.order);
		}
		/**
		* 若到点仍无人声明子席位，则自己接管容器。
		* @param slots - 客户端槽门面。
		* @param isHeld - 探针：本插件的 tab 工厂是否已被执行（= 有人声明了子席位）。
		* @param label - 导航标题；家族共享节的标题，不是本插件名。
		* @param log - console 前缀（带插件名）。
		* @param rank - 配置的接管分级（>= 1，缺省 FAMILY_CLAIM_RANK）。在默认时刻读取：
		*   配置异步到达，读到更大的值就再等 (rank - 1) 个 STEP 才检查。
		* @returns 取消定时器与撤销接管注册的 disposer。
		*/
		function claimFamilyHostIfOrphaned(slots, isHeld, label, log, ownTab, rank = () => 1) {
			let disposeClaim;
			let claimed = false;
			const claim = () => {
				if (isHeld()) return;
				const ledger = {
					getSnapshot: () => projectLedger(slots),
					subscribe: (listener) => slots.subscribe ? slots.subscribe(FAMILY_CHILD_KEY, listener) : () => void 0
				};
				/** ≤0.1.5 壳没有 renderSlot：从账本条目现挂组件，失败一律 null。 */
				const renderContributor = (id) => {
					try {
						const entry = slots.entries(FAMILY_CHILD_KEY).find((candidate) => String(optionsOf(candidate)["id"] ?? "") === id);
						const component = entry ? face(entry, "component") : void 0;
						const inject = entry ? face(entry, "inject") : void 0;
						if (typeof component !== "function") return null;
						const injected = typeof inject === "function" ? inject() : {};
						return (0, react.createElement)(component, injected ?? {});
					} catch {
						return null;
					}
				};
				try {
					const dispose = slots.register({
						name: "settings.section",
						id: FAMILY_SECTION_ID,
						order: 40,
						priority: FAMILY_HOST_PRIORITY,
						label,
						inject: () => ({
							hooks: { tabs: ledger },
							renderContributor,
							ownId: ownTab?.id,
							renderOwn: ownTab === void 0 ? void 0 : () => (0, react.createElement)(ownTab.component, ownTab.inject ? ownTab.inject() : {})
						}),
						children: { [FAMILY_CHILD_KEY]: {
							kind: "list",
							scope: "root"
						} }
					}, FamilyHostSection);
					if (typeof dispose === "function") disposeClaim = dispose;
					claimed = true;
					console.warn(`${log} family container unclaimed — took it over (children declared)`);
				} catch (error) {
					console.warn(`${log} family claim lost — withdrawing (${error instanceof Error ? error.message : String(error)})`);
				}
			};
			let timer = setTimeout(() => {
				const configured = rank();
				const extra = Number.isInteger(configured) && configured > 1 ? configured - 1 : 0;
				if (extra === 0) claim();
				else timer = setTimeout(claim, extra * FAMILY_CLAIM_STEP_MS);
			}, FAMILY_CLAIM_DELAY_MS);
			return () => {
				clearTimeout(timer);
				if (claimed) disposeClaim?.();
			};
		}
		//#endregion
		//#region src/options.ts
		/**
		* Optional behaviors set from this plugin's own profile entry
		* (`cordis.patch.yml` → `- id: input-traffic` → `config:`).
		*
		* The browser half receives no entry config (client modules are created by
		* name only), so the node half serves the normalized options on one GET
		* route and the client reads them once at mount. Every option is absent by
		* default, and absent means the stock behavior.
		*/
		const OPTIONS_ROUTE = "/api/input-traffic/options";
		/**
		* Keep only well-formed options; anything else falls back to the default.
		* @param raw - entry config as the loader passed it (may be undefined).
		*/
		function normalizeOptions(raw) {
			const config = typeof raw === "object" && raw !== null ? raw : {};
			const out = {};
			const rank = config["familyClaimRank"];
			if (typeof rank === "number" && Number.isInteger(rank) && rank >= 1) out.familyClaimRank = rank;
			if (config["officialDockFallback"] === true) out.officialDockFallback = true;
			if (config["pinFailureAlert"] === true) out.pinFailureAlert = true;
			return out;
		}
		//#endregion
		//#region src/client/host-options.ts
		/** Alert text for a failed busyEnter pin (option `pinFailureAlert`). */
		const PIN_FAILURE_ALERT = "Input Traffic: could not save busy Enter behavior. Check settings before sending input.";
		/**
		* Raise the blocking pin-failure alert when the option asks for it.
		* @param options - the options as currently known.
		*/
		function alertPinFailure(options) {
			if (options.pinFailureAlert === true && typeof window !== "undefined") window.alert(PIN_FAILURE_ALERT);
		}
		/**
		* Fetch the entry options the node half serves, once. Until the reply lands —
		* and forever on a node half without the route — every option is absent, so
		* callers read `current` at the moment they need it and fall back to defaults.
		* `ready` settles once with the final options and never rejects.
		*/
		function loadHostOptions() {
			const ref = {
				current: {},
				ready: Promise.resolve({})
			};
			if (typeof fetch !== "function") return ref;
			ref.ready = fetch(OPTIONS_ROUTE).then((response) => response.ok ? response.json() : void 0).then((body) => {
				const reply = body;
				if (reply?.ok === true) ref.current = normalizeOptions(reply.value);
				return ref.current;
			}).catch(() => ref.current);
			return ref;
		}
		//#endregion
		//#region src/client/index.ts
		/** Durable conversation settings namespace owned by ui-conversation. */
		const CONVERSATION_SETTINGS_NAMESPACE = "ui-conversation";
		/** Busy-Enter field inside that namespace; the plugin pins it to queue. */
		const BUSY_ENTER_FIELD = "busyEnter";
		/**
		* Display order of the queue strip inside `conversation.input.dock`.
		*
		* List rows render sorted by `order` ascending, so a value above every other
		* contributor keeps the strip as the bottom-most entry of the band — directly
		* on top of the composer card. Known contributors (stable across hosts
		* 0.1.5-rc.1 → 0.2.0-rc.2): `todo` 0, official `queue` 20,
		* `dsh-perm-gate.notice` 30, `dsh-tidy-display-entry` 0. DSH has no "last"
		* slot semantics, so this is a convention, not a
		* structural guarantee: a third party registering a larger value could still
		* land below us.
		*/
		const QUEUE_DOCK_ORDER = 1e3;
		/**
		* Deliver one plain-text message into the session's next step. The exposed
		* conversation `send` verb only queues into the next turn, so resume steers
		* through the session face's steer-mode prompt instead (no harness change).
		* @param ctx - root context (resolves the session face behind the scope).
		* @param actx - agent-scoped context of the owning session.
		* @param text - message text to deliver.
		*/
		function steerPrompt(ctx, actx, text) {
			return sendAtSafePoint(actx, ctx.sessions, text);
		}
		/**
		* Read one queue row's fate from the host for an ambiguous removal.
		* @param ctx - client root context (carries the remote session face).
		* @param sessionId - owning session id.
		* @param itemId - the original queue id.
		*/
		function queueRowReader(ctx) {
			let remote;
			try {
				remote = ctx.remote;
			} catch {
				remote = void 0;
			}
			if (remote === void 0) return void 0;
			return (sessionId) => (itemId) => readHostQueueRow(remote, sessionId, itemId);
		}
		/**
		* Services required by the browser half. Only the six-line-universal faces
		* live here — the durable-settings face (`configForms` on 0.1.7+,
		* `settingsScope` on ≤0.1.5) is resolved by scoped sub-injects inside the
		* compat waist, because a plugin-level inject of a per-line service would
		* leave the WHOLE fiber PENDING on the other line (silent total deactivation).
		*/
		const inject = [
			"slots",
			"locale",
			"sessions",
			"conversation"
		];
		/**
		* Client plugin body: dictionaries, busy-Enter pinning, and the two slot
		* shadowings.
		* @param ctx - client root context.
		*/
		function apply(ctx) {
			initRecoveryPersistence();
			ctx.effect(() => ctx.locale.register(NS, dictionaries), "dsh-input-traffic: dictionaries");
			const tFamily = ctx.locale.bind(NS);
			const hostOptions = loadHostOptions();
			hostOptions.ready.then((options) => {
				if (options.officialDockFallback === true) showOfficialQueueDock();
			});
			const familyScopeRef = {};
			const bridgeScope = new BridgeDocHandle(CONVERSATION_SETTINGS_NAMESPACE);
			let nativeScopeResolved = false;
			let bridgePinned = false;
			bridgeScope.subscribe(() => {
				if (bridgePinned || nativeScopeResolved) return;
				if (bridgeScope.getSnapshot().status !== "ready") return;
				bridgePinned = true;
				bridgeScope.set(BUSY_ENTER_FIELD, "queue").catch((e) => {
					console.warn("[dsh-input-traffic] bridge busyEnter pin failed:", e);
					hostOptions.ready.then(alertPinFailure);
				});
			});
			ctx.slots.inject("dsh-family.tab", () => ctx.slots.register({
				name: "dsh-family.tab",
				id: "input-traffic",
				order: 50,
				label: () => tFamily("family.title"),
				locale: NS,
				inject: () => ({ scope: familyScopeRef.scope ?? bridgeScope })
			}, InputTrafficFamilyCard));
			ctx.effect(() => claimFamilyHostIfOrphaned(ctx.slots, () => {
				try {
					return ctx.slots.entries("settings.section").some((e) => String((e.options ?? {}).id ?? "") === "dsh-family");
				} catch {
					return false;
				}
			}, () => "起子插件设置", "[dsh-input-traffic]", {
				id: "input-traffic",
				component: InputTrafficFamilyCard,
				inject: () => ({ scope: familyScopeRef.scope ?? bridgeScope })
			}, () => hostOptions.current.familyClaimRank ?? 1), "dsh-input-traffic: family host backstop");
			const readQueueRowFor = queueRowReader(ctx);
			registerSettingsFaces(ctx, {
				namespace: CONVERSATION_SETTINGS_NAMESPACE,
				field: BUSY_ENTER_FIELD,
				value: "queue",
				onScope: (scope) => {
					familyScopeRef.scope = scope;
					nativeScopeResolved = true;
				},
				onError: (error) => {
					console.warn("[dsh-input-traffic] busyEnter pin failed:", error);
					hostOptions.ready.then(alertPinFailure);
				}
			});
			ctx.slots.inject("conversation.input.dock", () => ctx.slots.register({
				name: "conversation.input.dock",
				id: "queue",
				order: QUEUE_DOCK_ORDER,
				priority: -1,
				locale: NS,
				inject: (sessionId) => {
					const actx = ctx.sessions.scope(sessionId);
					if (actx === void 0) throw new Error(`steer dock: session "${sessionId}" resolved no scope`);
					const conversation = actx.get("conversation");
					if (conversation === void 0) throw new Error("steer dock: conversation service unavailable");
					return {
						readQueueRow: readQueueRowFor?.(String(sessionId)),
						updateQueue: (itemId, action) => conversation.updateQueue(itemId, action),
						cancel: () => conversation.cancel(),
						send: (text) => conversation.send(text),
						setDraft: draftWriter(conversation, actx),
						notify: (level, text) => {
							conversation.input.for(actx).notify(level, text);
						},
						setComposerBlock: (reason) => {
							conversation.blocks.set(sessionId, reason === void 0 ? void 0 : { reason });
						}
					};
				}
			}, SteerQueueDock));
			ctx.slots.inject("conversation.input.right", () => ctx.slots.register({
				name: "conversation.input.right",
				id: "steer-freeze",
				order: 30,
				locale: NS,
				inject: (sessionId) => {
					const actx = ctx.sessions.scope(sessionId);
					if (actx === void 0) throw new Error(`steer freeze: session "${sessionId}" resolved no scope`);
					const conversation = actx.get("conversation");
					if (conversation === void 0) throw new Error("steer freeze: conversation service unavailable");
					return {
						readQueueRow: readQueueRowFor?.(String(sessionId)),
						updateQueue: (itemId, action) => conversation.updateQueue(itemId, action),
						cancel: () => conversation.cancel(),
						send: (text) => conversation.send(text),
						sendSteer: (text) => steerPrompt(ctx, actx, text),
						sessionId: String(sessionId),
						setDraft: draftWriter(conversation, actx),
						notify: (level, text) => {
							conversation.input.for(actx).notify(level, text);
						},
						setComposerBlock: (reason) => {
							conversation.blocks.set(sessionId, reason === void 0 ? void 0 : { reason });
						}
					};
				}
			}, FreezeButton));
			ctx.slots.inject("settings.general.item", () => ctx.slots.register({
				name: "settings.general.item",
				id: "composer-enter",
				order: 20,
				priority: -1,
				locale: NS
			}, HideEnterRow));
		}
		//#endregion
		exports.QUEUE_DOCK_ORDER = QUEUE_DOCK_ORDER;
		exports.apply = apply;
		exports.inject = inject;
		return module.exports;
	}
});

//# sourceMappingURL=client.js.map