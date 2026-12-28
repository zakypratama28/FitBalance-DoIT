import 'package:material_ui/material_ui.dart';

import '../controller.dart';
import '../core/validation.dart';
import '../theme.dart';
import 'common.dart';

enum _AuthMode { signIn, signUp }

class LoginScreen extends StatefulWidget {
  const LoginScreen({super.key, required this.controller});

  final AppController controller;

  @override
  State<LoginScreen> createState() => _LoginScreenState();
}

class _LoginScreenState extends State<LoginScreen> {
  final _nameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmController = TextEditingController();
  _AuthMode _mode = _AuthMode.signIn;
  bool _pending = false;
  String? _error;

  @override
  void dispose() {
    _nameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    _confirmController.dispose();
    super.dispose();
  }

  void _switchMode(_AuthMode mode) {
    setState(() {
      _mode = mode;
      _error = null;
    });
  }

  Future<void> _submit() async {
    if (_pending) return;
    setState(() {
      _error = null;
      _pending = true;
    });

    final creating = _mode == _AuthMode.signUp;
    String? error;
    if (creating) {
      error = validateDisplayName(_nameController.text) ??
          validateEmail(_emailController.text) ??
          validatePassword(_passwordController.text);
      if (error == null && _passwordController.text != _confirmController.text) {
        error = 'Ulangi kata sandi belum sama.';
      }
    } else {
      error = validateEmail(_emailController.text);
      if (error == null && _passwordController.text.isEmpty) {
        error = 'Kata sandi wajib diisi.';
      }
    }

    error ??= creating
        ? await widget.controller.register(
            name: _nameController.text,
            email: _emailController.text,
            password: _passwordController.text,
          )
        : await widget.controller.login(
            email: _emailController.text,
            password: _passwordController.text,
          );

    if (!mounted) return;
    setState(() {
      _pending = false;
      _error = error;
    });
  }

  @override
  Widget build(BuildContext context) {
    final colors = context.colors;
    final texts = context.texts;
    final creating = _mode == _AuthMode.signUp;

    Widget modeButton(_AuthMode mode, String label) {
      final selected = _mode == mode;
      return Expanded(
        child: Semantics(
          button: true,
          selected: selected,
          child: Material(
            color: selected ? colors.card : Colors.transparent,
            borderRadius: BorderRadius.circular(14),
            child: InkWell(
              onTap: () => _switchMode(mode),
              borderRadius: BorderRadius.circular(14),
              child: Container(
                height: 44,
                alignment: Alignment.center,
                child: Text(
                  label,
                  style: texts.bodyMedium?.copyWith(
                    fontWeight: FontWeight.w700,
                    color: selected ? colors.foreground : colors.mutedForeground,
                  ),
                ),
              ),
            ),
          ),
        ),
      );
    }

    return Scaffold(
      body: SafeArea(
        child: Center(
          child: SingleChildScrollView(
            padding: const EdgeInsets.fromLTRB(20, 28, 20, 24),
            child: ConstrainedBox(
              constraints: const BoxConstraints(maxWidth: 430),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  HeroCard(
                    child: Row(
                      children: [
                        Container(
                          width: 64,
                          height: 64,
                          decoration: BoxDecoration(
                            color: colors.heroTrack,
                            borderRadius: BorderRadius.circular(20),
                          ),
                          child: Icon(Icons.rice_bowl_rounded, color: colors.accent, size: 36),
                        ),
                        const SizedBox(width: 14),
                        Expanded(
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text('SeimbangKu',
                                  style: texts.titleLarge?.copyWith(color: Colors.white)),
                              const SizedBox(height: 4),
                              Text(
                                'Catat makan dan gerak, tanpa menghakimi.',
                                style: texts.bodySmall?.copyWith(color: colors.heroMuted, fontSize: 13),
                              ),
                            ],
                          ),
                        ),
                      ],
                    ),
                  ),
                  const SizedBox(height: 24),
                  Text('Masuk atau daftar', style: texts.headlineMedium),
                  const SizedBox(height: 8),
                  Text(
                    'Akun tersimpan di server SeimbangKu. Data kesehatanmu tetap di HP ini dan bisa dibuka offline setelah masuk.',
                    style: texts.bodyMedium?.copyWith(color: colors.mutedForeground),
                  ),
                  const SizedBox(height: 18),
                  Container(
                    padding: const EdgeInsets.all(4),
                    decoration: BoxDecoration(color: colors.muted, borderRadius: BorderRadius.circular(18)),
                    child: Row(
                      children: [
                        modeButton(_AuthMode.signIn, 'Masuk'),
                        modeButton(_AuthMode.signUp, 'Daftar'),
                      ],
                    ),
                  ),
                  const SizedBox(height: 18),
                  if (creating) ...[
                    FieldLabel(
                      label: 'Nama',
                      child: TextField(
                        controller: _nameController,
                        textInputAction: TextInputAction.next,
                        maxLength: 80,
                        decoration: const InputDecoration(counterText: ''),
                      ),
                    ),
                    const SizedBox(height: 14),
                  ],
                  FieldLabel(
                    label: 'Email',
                    child: TextField(
                      controller: _emailController,
                      keyboardType: TextInputType.emailAddress,
                      textInputAction: TextInputAction.next,
                      autocorrect: false,
                      decoration: const InputDecoration(hintText: 'nama@email.com'),
                    ),
                  ),
                  const SizedBox(height: 14),
                  FieldLabel(
                    label: 'Kata sandi',
                    child: TextField(
                      controller: _passwordController,
                      obscureText: true,
                      textInputAction: creating ? TextInputAction.next : TextInputAction.done,
                      onSubmitted: creating ? null : (_) => _submit(),
                      decoration: const InputDecoration(hintText: 'Minimal 8 karakter'),
                    ),
                  ),
                  if (creating) ...[
                    const SizedBox(height: 14),
                    FieldLabel(
                      label: 'Ulangi kata sandi',
                      child: TextField(
                        controller: _confirmController,
                        obscureText: true,
                        textInputAction: TextInputAction.done,
                        onSubmitted: (_) => _submit(),
                      ),
                    ),
                  ],
                  if (_error != null) ...[
                    const SizedBox(height: 14),
                    ErrorBox(message: _error!),
                  ],
                  const SizedBox(height: 20),
                  FilledButton(
                    onPressed: _pending ? null : _submit,
                    child: Text(_pending ? 'Memproses...' : creating ? 'Buat akun' : 'Masuk'),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Butuh internet untuk masuk atau daftar. Setelah itu aplikasi bisa dibuka offline dengan sesi tersimpan. Data kesehatan tidak dikirim ke server dan akan hilang kalau aplikasi dihapus.',
                    textAlign: TextAlign.center,
                    style: texts.bodySmall?.copyWith(color: colors.mutedForeground),
                  ),
                ],
              ),
            ),
          ),
        ),
      ),
    );
  }
}
