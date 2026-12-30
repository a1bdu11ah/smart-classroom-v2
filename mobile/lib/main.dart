import 'campus_art.dart';
import 'welcome.dart';
import 'dart:async';
import 'dart:convert';

import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:http/http.dart' as http;
import 'package:mobile_scanner/mobile_scanner.dart';
import 'package:url_launcher/url_launcher.dart';

void main() => runApp(const ClassSync());

class ClassSync extends StatelessWidget {
  const ClassSync({super.key});
  @override
  Widget build(BuildContext context) => MaterialApp(
    title: 'Class-Sync',
    debugShowCheckedModeBanner: false,
    theme: ThemeData(
      colorScheme: ColorScheme.fromSeed(
        seedColor: teal,
        primary: teal,
        onSurface: ink,
        surface: Colors.white,
      ),
      scaffoldBackgroundColor: const Color(0xfff2f7f7),
      appBarTheme: const AppBarTheme(
        backgroundColor: Colors.transparent,
        surfaceTintColor: Colors.transparent,
      ),
      navigationBarTheme: const NavigationBarThemeData(
        backgroundColor: Colors.white,
        indicatorColor: Color(0xffa8edda),
        height: 72,
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(0, 54),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(16),
          ),
          textStyle: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        filled: true,
        fillColor: Colors.white,
        hintStyle: const TextStyle(color: Color(0xff637681), fontSize: 15),
        prefixIconColor: teal,
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(15),
          borderSide: const BorderSide(color: Color(0xffccd9de)),
        ),
        border: OutlineInputBorder(borderRadius: BorderRadius.circular(15)),
      ),
      cardTheme: CardThemeData(
        elevation: 0,
        color: Colors.white,
        margin: const EdgeInsets.only(bottom: 12),
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(22)),
      ),
    ),
    home: const Campus(),
  );
}

class Campus extends StatefulWidget {
  const Campus({super.key});
  @override
  State<Campus> createState() => _CampusState();
}

class _CampusState extends State<Campus> {
  final email = TextEditingController();
  final password = TextEditingController();
  String token = '', role = '', name = '', query = '', error = '', date = '';
  int tab = 0, generation = 0;
  bool busy = false;
  int day = -1;
  String availability = 'All';
  Timer? timer;
  List rooms = [], classes = [], attendance = [];
  Map? active;
  static const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  static const origin = String.fromEnvironment(
    'API_ORIGIN',
    defaultValue: 'http://10.0.2.2:3001',
  );
  @override
  void dispose() {
    timer?.cancel();
    email.dispose();
    password.dispose();
    super.dispose();
  }

  Future<dynamic> request(String path, [Map? body]) async {
    final uri = Uri.parse('${kIsWeb ? Uri.base.origin : origin}/api$path');
    final headers = {
      'Content-Type': 'application/json',
      'Authorization': 'Bearer $token',
    };
    final response =
        await (body == null
                ? http.get(uri, headers: headers)
                : http.post(uri, headers: headers, body: jsonEncode(body)))
            .timeout(const Duration(seconds: 12));
    final data = jsonDecode(utf8.decode(response.bodyBytes));
    if (response.statusCode >= 400) throw Exception(data['error']);
    return data;
  }

  Future<void> login() async {
    if (email.text.trim().isEmpty || password.text.isEmpty) {
      setState(() => error = 'Enter your university email and password.');
      return;
    }
    setState(() {
      busy = true;
      error = '';
    });
    try {
      final data = await request('/login', {
        'email': email.text.trim(),
        'password': password.text,
      });
      if (!mounted) return;
      password.clear();
      setState(() {
        token = data['token'];
        role = data['user']['role'];
        name = data['user']['name'];
      });
      await refresh();
    } catch (e) {
      if (mounted)
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Future<void> refresh() async {
    timer?.cancel();
    final current = ++generation;
    try {
      final results = await Future.wait([
        request('/rooms'),
        request('/timetable'),
        if (role == 'teacher') request('/session'),
        if (role == 'admin')
          request('/admin/attendance${date.isEmpty ? '' : '?date=$date'}'),
      ]);
      if (!mounted || current != generation) return;
      setState(() {
        rooms = results[0];
        classes = results[1];
        if (role == 'teacher') active = results[2];
        if (role == 'admin') attendance = results[2]['rows'];
        error = '';
      });
    } catch (e) {
      if (mounted && current == generation)
        setState(() => error = e.toString().replaceFirst('Exception: ', ''));
    }
    if (mounted && current == generation)
      timer = Timer(const Duration(seconds: 5), refresh);
  }

  Future<void> scan() async {
    final action = active == null ? 'start' : 'end';
    final code = await Navigator.push<String>(
      context,
      MaterialPageRoute(builder: (_) => const ScanPage()),
    );
    if (code == null || !mounted) return;
    setState(() => busy = true);
    try {
      final result = await request('/scan', {'action': action, 'code': code});
      if (mounted)
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(result['message'])));
      await refresh();
    } catch (e) {
      if (mounted)
        ScaffoldMessenger.of(
          context,
        ).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => busy = false);
    }
  }

  Widget mapButton(Map room) => TextButton.icon(
    icon: const Icon(Icons.place_outlined),
    label: const Text('Open map'),
    onPressed: () async {
      final messenger = ScaffoldMessenger.of(context);
      if (!await launchUrl(Uri.parse(room['map_url'])))
        messenger.showSnackBar(
          const SnackBar(content: Text('Unable to open map')),
        );
    },
  );

  Widget tile(String title, String details, String status, {Map? room}) {
    final good = ['Present', 'In session', 'Available'].contains(status);
    final warning = ['No scan', 'Occupied'].contains(status);
    final accent = good
        ? teal
        : warning
        ? const Color(0xffa73723)
        : const Color(0xff225780);
    final tint = good
        ? const Color(0xffd8f8eb)
        : warning
        ? const Color(0xffffe6df)
        : const Color(0xffe1f1ff);
    final icon = [
      Icons.meeting_room_rounded,
      Icons.menu_book_rounded,
      Icons.person_rounded,
    ][tab];
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(17),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Row(
              children: [
                Container(
                  padding: const EdgeInsets.all(10),
                  decoration: BoxDecoration(
                    borderRadius: BorderRadius.circular(13),
                    color: tint,
                  ),
                  child: Icon(icon, color: accent, size: 22),
                ),
                const SizedBox(width: 12),
                Expanded(
                  child: Text(
                    title,
                    style: const TextStyle(
                      fontSize: 18,
                      fontWeight: FontWeight.w800,
                      letterSpacing: -0.4,
                    ),
                  ),
                ),
                const SizedBox(width: 6),
                Container(
                  padding: const EdgeInsets.symmetric(
                    horizontal: 10,
                    vertical: 6,
                  ),
                  decoration: BoxDecoration(
                    color: tint,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(
                    status,
                    style: TextStyle(
                      color: accent,
                      fontSize: 12,
                      fontWeight: FontWeight.bold,
                    ),
                  ),
                ),
              ],
            ),
            const SizedBox(height: 12),
            Text(
              details,
              style: const TextStyle(
                color: Color(0xff425c6a),
                height: 1.55,
                fontSize: 15,
              ),
            ),
            if (room?['map_url'] != null) mapButton(room!),
          ],
        ),
      ),
    );
  }

  Widget filters(List<String> labels, int selected, ValueChanged<int> choose) =>
      Padding(
        padding: const EdgeInsets.symmetric(vertical: 12),
        child: Wrap(
          spacing: 8,
          runSpacing: 4,
          children: [
            for (int i = 0; i < labels.length; i++)
              ChoiceChip(
                label: Text(labels[i]),
                selected: i == selected,
                showCheckmark: false,
                selectedColor: ink,
                backgroundColor: Colors.white,
                side: BorderSide.none,
                shape: const StadiumBorder(),
                labelStyle: TextStyle(
                  color: i == selected ? Colors.white : ink,
                  fontWeight: FontWeight.w600,
                ),
                onSelected: (_) => choose(i),
              ),
          ],
        ),
      );

  Widget banner(String title) {
    final available = rooms.where((r) => r['status'] == 'Available').length;
    final subtitle = tab == 0
        ? "$available of ${rooms.length} ${rooms.length == 1 ? 'room' : 'rooms'} free"
        : tab == 1
        ? "${classes.length} ${classes.length == 1 ? 'class' : 'classes'} this week"
        : role == 'admin'
        ? 'QR check-ins · PKT'
        : active == null
        ? 'Ready to start'
        : 'Class in progress';
    return Container(
      clipBehavior: Clip.antiAlias,
      decoration: BoxDecoration(
        color: sky,
        borderRadius: BorderRadius.circular(24),
      ),
      margin: const EdgeInsets.only(bottom: 18),
      child: LayoutBuilder(
        builder: (context, size) {
          final artWidth = (size.maxWidth * .42).clamp(100.0, 258.0);
          return Stack(
            children: [
              Positioned(
                right: 0,
                bottom: 0,
                width: artWidth,
                height: artWidth * .65,
                child: const CampusArt(),
              ),
              Padding(
                padding: EdgeInsets.fromLTRB(18, 20, artWidth + 3, 22),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      '$name · $role',
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        color: Color(0xff32556a),
                      ),
                    ),
                    const SizedBox(height: 12),
                    Text(
                      title,
                      style: TextStyle(
                        fontSize: size.maxWidth < 390 ? 23 : 30,
                        height: 1.1,
                        letterSpacing: -.8,
                        fontWeight: FontWeight.w900,
                      ),
                    ),
                    const SizedBox(height: 8),
                    Text(
                      subtitle,
                      style: const TextStyle(fontWeight: FontWeight.w600),
                    ),
                  ],
                ),
              ),
            ],
          );
        },
      ),
    );
  }

  Widget empty(String message) => Padding(
    padding: const EdgeInsets.symmetric(vertical: 36),
    child: Column(
      children: [
        const Icon(Icons.event_busy_rounded, size: 36, color: teal),
        const SizedBox(height: 12),
        Text(message),
      ],
    ),
  );

  String clock(String? stamp) => stamp == null
      ? '—'
      : DateTime.parse(stamp)
            .toUtc()
            .add(const Duration(hours: 5))
            .toIso8601String()
            .substring(11, 19);
  Future<void> chooseDate() async {
    final today = DateTime.now().toUtc().add(const Duration(hours: 5));
    final selected = await showDatePicker(
      context: context,
      initialDate: date.isEmpty ? today : DateTime.parse(date),
      firstDate: DateTime(2000),
      lastDate: DateTime(2100),
    );
    if (selected == null || !mounted) return;
    setState(() {
      date = selected.toIso8601String().substring(0, 10);
      attendance = [];
    });
    await refresh();
  }

  List<Widget> content() {
    if (tab == 0) {
      final filtered = rooms.where(
        (r) =>
            (availability == 'All' || r['status'] == availability) &&
            "${r['name']} ${r['building']} ${r['floor']} ${r['capacity']}"
                .toLowerCase()
                .contains(query),
      );
      return [
        TextFormField(
          initialValue: query,
          decoration: const InputDecoration(
            prefixIcon: Icon(Icons.search),
            hintText: 'Room, building, floor or seats',
          ),
          onChanged: (v) => setState(() => query = v.toLowerCase()),
        ),
        filters(
          const ['All', 'Available', 'Occupied'],
          ['All', 'Available', 'Occupied'].indexOf(availability),
          (i) => setState(
            () => availability = ['All', 'Available', 'Occupied'][i],
          ),
        ),
        if (filtered.isEmpty && !busy) empty('No matching rooms'),
        for (final r in filtered)
          tile(
            r['name'],
            "${r['building']} · Floor ${r['floor']} · ${r['capacity']} seats",
            r['status'],
            room: r,
          ),
      ];
    }
    if (tab == 1) {
      final week = classes.where((c) => day == -1 || c['day'] == day);
      return [
        filters(['All', ...days], day + 1, (i) => setState(() => day = i - 1)),
        if (week.isEmpty && !busy) empty('No scheduled classes'),
        for (final c in week)
          tile(
            c['course'],
            "${c['start']} – ${c['end']} · ${c['room']}\n${c['teacher']} · ${c['section']}",
            days[c['day']],
            room: rooms.where((r) => r['id'] == c['room_id']).firstOrNull,
          ),
      ];
    }
    if (role == 'teacher')
      return [
        const Padding(
          padding: EdgeInsets.symmetric(vertical: 24),
          child: Icon(Icons.qr_code_scanner_rounded, size: 92, color: teal),
        ),
        const Padding(
          padding: EdgeInsets.only(bottom: 22),
          child: Text(
            'Scan the same classroom QR code when you arrive and when you leave.',
            textAlign: TextAlign.center,
            style: TextStyle(fontSize: 16, height: 1.5),
          ),
        ),
        if (active != null)
          tile(
            active!['room'],
            "Started ${clock(active!['started'])} PKT",
            'In session',
          ),
        FilledButton.icon(
          onPressed: busy ? null : scan,
          icon: const Icon(Icons.qr_code_scanner),
          label: Text(
            active == null ? 'Scan to start class' : 'Scan to end class',
          ),
        ),
      ];
    return [
      Align(
        alignment: Alignment.centerLeft,
        child: OutlinedButton.icon(
          onPressed: chooseDate,
          icon: const Icon(Icons.calendar_today),
          label: Text(date.isEmpty ? 'Today · Karachi' : date),
        ),
      ),
      const Padding(
        padding: EdgeInsets.symmetric(vertical: 12),
        child: Text('QR scans · Current weekly timetable · PKT'),
      ),
      if (attendance.isEmpty && !busy) empty('No classes or scans'),
      for (final r in attendance)
        tile(
          r['teacher'] ?? 'Unassigned',
          "${r['course'] ?? 'Recorded session'} · ${r['room']} ${r['section'] ?? ''}\n${r['start'] ?? '—'} – ${r['end'] ?? '—'}\nIn  ${clock(r['started'])}    Out  ${clock(r['ended'])}${r['closed_by_admin'] == 1 ? ' (admin)' : ''}",
          r['status'],
        ),
    ];
  }

  @override
  Widget build(BuildContext context) => CampusBackdrop(child: workspace());

  Widget workspace() {
    if (token.isEmpty)
      return Scaffold(
        backgroundColor: Colors.transparent,
        body: SafeArea(
          child: Welcome(
            email: email,
            password: password,
            busy: busy,
            error: error,
            login: login,
          ),
        ),
      );
    final titles = [
      'Classrooms',
      'Timetable',
      if (role == 'admin')
        'Teacher attendance'
      else if (role == 'teacher')
        'Scan QR',
    ];
    final icons = [
      Icons.meeting_room_outlined,
      Icons.calendar_month,
      role == 'teacher' ? Icons.qr_code : Icons.fact_check_outlined,
    ];
    return Scaffold(
      backgroundColor: Colors.transparent,
      appBar: AppBar(
        title: const Brand(),
        centerTitle: false,
        actions: [
          IconButton(
            tooltip: 'Sign out',
            onPressed: () {
              generation++;
              timer?.cancel();
              Navigator.pushReplacement(
                context,
                MaterialPageRoute(builder: (_) => const Campus()),
              );
            },
            icon: const Icon(Icons.logout),
          ),
        ],
      ),
      body: Center(
        child: ConstrainedBox(
          constraints: const BoxConstraints(maxWidth: 790),
          child: RefreshIndicator(
            onRefresh: refresh,
            child: AnimatedSwitcher(
              duration: const Duration(milliseconds: 220),
              child: ListView(
                key: ValueKey(tab),
                physics: const AlwaysScrollableScrollPhysics(),
                padding: const EdgeInsets.symmetric(
                  horizontal: 16,
                  vertical: 12,
                ),
                children: [
                  banner(titles[tab]),
                  if (busy) const LinearProgressIndicator(),
                  if (error.isNotEmpty)
                    Text(error, style: const TextStyle(color: Colors.red)),
                  ...content(),
                ],
              ),
            ),
          ),
        ),
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: tab,
        onDestinationSelected: (i) => setState(() => tab = i),
        destinations: [
          for (int i = 0; i < titles.length; i++)
            NavigationDestination(
              icon: Icon(icons[i]),
              label: titles[i] == 'Teacher attendance'
                  ? 'Attendance'
                  : titles[i],
            ),
        ],
      ),
    );
  }
}

class ScanPage extends StatefulWidget {
  const ScanPage({super.key});
  @override
  State<ScanPage> createState() => _ScanPageState();
}

class _ScanPageState extends State<ScanPage> {
  bool done = false;
  @override
  Widget build(BuildContext context) => Scaffold(
    appBar: AppBar(title: const Text('Scan classroom QR')),
    body: MobileScanner(
      onDetect: (capture) {
        final code = capture.barcodes.firstOrNull?.rawValue;
        if (!done && code != null && mounted) {
          done = true;
          Navigator.pop(context, code);
        }
      },
    ),
  );
}
